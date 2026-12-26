import { decompressFrames, parseGIF } from 'gifuct-js';

export interface DecodedGifFrame {
  /** Composited full-frame image ready to pass to ctx.drawImage() */
  source: CanvasImageSource;
  /** Original frame duration in milliseconds */
  durationMs: number;
  width: number;
  height: number;
}

export interface DecodedGif {
  width: number;
  height: number;
  frames: DecodedGifFrame[];
  /** Engine used so we can report accurate debug info if needed */
  decoder: 'ImageDecoder' | 'gifuct-js';
  /** Releases all ImageBitmap / canvas resources immediately */
  dispose: () => void;
}

interface NativeImageDecoderLike {
  tracks: {
    ready: Promise<void>;
    selectedTrack: { frameCount?: number } | null;
  };
  decode: (opts: { frameIndex: number }) => Promise<{
    image: VideoFrame & {
      duration?: number | null;
      displayWidth: number;
      displayHeight: number;
      close: () => void;
    };
  }>;
  close: () => void;
}

type ImageDecoderConstructorLike = {
  new (init: { data: BufferSource; type: string }): NativeImageDecoderLike;
  isTypeSupported?: (type: string) => Promise<boolean>;
};

const MIN_FRAME_DELAY_MS = 20;
const DEFAULT_FRAME_DELAY_MS = 100;
const MAX_GIF_FRAMES = 320;

function getNativeImageDecoder(): ImageDecoderConstructorLike | null {
  if (typeof window === 'undefined') return null;
  const ctor = (window as unknown as { ImageDecoder?: ImageDecoderConstructorLike }).ImageDecoder;
  return typeof ctor === 'function' ? ctor : null;
}

/**
 * Decodes all frames of a GIF using the native WebCodecs ImageDecoder API
 * (handles disposal methods, transparency, and original microsecond timings natively).
 */
async function decodeWithImageDecoder(buffer: ArrayBuffer): Promise<DecodedGif> {
  const ImageDecoderCtor = getNativeImageDecoder();
  if (!ImageDecoderCtor) {
    throw new Error('ImageDecoder API unavailable');
  }

  if (typeof ImageDecoderCtor.isTypeSupported === 'function') {
    const supported = await ImageDecoderCtor.isTypeSupported('image/gif');
    if (!supported) {
      throw new Error('ImageDecoder does not support image/gif');
    }
  }

  const decoder = new ImageDecoderCtor({
    data: buffer.slice(0),
    type: 'image/gif',
  });

  const bitmaps: ImageBitmap[] = [];
  const frames: DecodedGifFrame[] = [];

  try {
    await decoder.tracks.ready;
    const rawCount = decoder.tracks.selectedTrack?.frameCount ?? 1;
    const count = Math.max(1, Math.min(MAX_GIF_FRAMES, rawCount));

    let gifW = 0;
    let gifH = 0;

    for (let i = 0; i < count; i++) {
      const { image } = await decoder.decode({ frameIndex: i });
      const w = image.displayWidth;
      const h = image.displayHeight;
      if (i === 0) {
        gifW = w;
        gifH = h;
      }

      // ImageDecoder returns duration in microseconds
      const rawMs = typeof image.duration === 'number' && image.duration > 0
        ? image.duration / 1000
        : DEFAULT_FRAME_DELAY_MS;
      const durationMs = rawMs < MIN_FRAME_DELAY_MS ? DEFAULT_FRAME_DELAY_MS : rawMs;

      const bitmap = await createImageBitmap(image);
      image.close();

      bitmaps.push(bitmap);
      frames.push({
        source: bitmap,
        durationMs,
        width: w,
        height: h,
      });
    }

    decoder.close();

    return {
      width: gifW || frames[0]?.width || 1,
      height: gifH || frames[0]?.height || 1,
      frames,
      decoder: 'ImageDecoder',
      dispose: () => {
        for (const bmp of bitmaps) {
          try {
            bmp.close();
          } catch {
            // Ignore already closed bitmaps
          }
        }
        bitmaps.length = 0;
      },
    };
  } catch (err) {
    try {
      decoder.close();
    } catch {
      // Ignore
    }
    for (const bmp of bitmaps) {
      try {
        bmp.close();
      } catch {
        // Ignore
      }
    }
    throw err;
  }
}

/**
 * Fallback GIF decoder powered by `gifuct-js`.
 * Correctly composites every frame patch onto a full-sized accumulator canvas
 * and handles all GIF disposal types:
 *  - 0 / 1: leave the graphic in place (draw next frame on top)
 *  - 2: restore the frame's rectangle to background / transparent
 *  - 3: restore the canvas to its state before drawing the frame
 */
async function decodeWithGifuct(buffer: ArrayBuffer): Promise<DecodedGif> {
  const parsed = parseGIF(buffer);
  const rawFrames = decompressFrames(parsed, true);
  if (!rawFrames || rawFrames.length === 0) {
    throw new Error('No frames found in GIF file');
  }

  const width = Math.max(1, parsed.lsd?.width || rawFrames[0].dims.width);
  const height = Math.max(1, parsed.lsd?.height || rawFrames[0].dims.height);

  // Full accumulator canvas keeps composited pixel state across frames
  const compCanvas = document.createElement('canvas');
  compCanvas.width = width;
  compCanvas.height = height;
  const compCtx = compCanvas.getContext('2d', { willReadFrequently: true });
  if (!compCtx) {
    throw new Error('Canvas 2D context unavailable');
  }
  compCtx.clearRect(0, 0, width, height);

  // Reusable patch canvas avoids allocating a new canvas per patch
  const patchCanvas = document.createElement('canvas');
  const patchCtx = patchCanvas.getContext('2d');
  if (!patchCtx) {
    throw new Error('Patch canvas context unavailable');
  }

  const framesToDecode = rawFrames.slice(0, MAX_GIF_FRAMES);
  const frames: DecodedGifFrame[] = [];
  const bitmaps: ImageBitmap[] = [];
  const fallbackCanvases: HTMLCanvasElement[] = [];

  for (let i = 0; i < framesToDecode.length; i++) {
    const f = framesToDecode[i];
    const { left, top, width: pw, height: ph } = f.dims;

    // Save snapshot BEFORE drawing when disposalType === 3 (restore to previous)
    let previousSnapshot: ImageData | null = null;
    if (f.disposalType === 3) {
      previousSnapshot = compCtx.getImageData(0, 0, width, height);
    }

    // Draw the frame patch at its exact offset
    if (pw > 0 && ph > 0 && f.patch && f.patch.length === pw * ph * 4) {
      if (patchCanvas.width !== pw) patchCanvas.width = pw;
      if (patchCanvas.height !== ph) patchCanvas.height = ph;
      const imgData = new ImageData(new Uint8ClampedArray(f.patch), pw, ph);
      patchCtx.putImageData(imgData, 0, 0);
      compCtx.drawImage(patchCanvas, left, top);
    }

    // Capture a full-frame snapshot so playback stays glitch-free
    let source: CanvasImageSource;
    if (typeof createImageBitmap === 'function') {
      const bmp = await createImageBitmap(compCanvas);
      bitmaps.push(bmp);
      source = bmp;
    } else {
      const frameCanvas = document.createElement('canvas');
      frameCanvas.width = width;
      frameCanvas.height = height;
      const fCtx = frameCanvas.getContext('2d');
      fCtx?.drawImage(compCanvas, 0, 0);
      fallbackCanvases.push(frameCanvas);
      source = frameCanvas;
    }

    // Browsers treat 0ms or <20ms GIF frame delays as 100ms
    const delayMs =
      typeof f.delay === 'number' && f.delay >= MIN_FRAME_DELAY_MS
        ? f.delay
        : DEFAULT_FRAME_DELAY_MS;

    frames.push({ source, durationMs: delayMs, width, height });

    // Apply disposal AFTER capturing this frame so the NEXT frame starts cleanly
    if (f.disposalType === 2) {
      compCtx.clearRect(left, top, pw, ph);
    } else if (f.disposalType === 3 && previousSnapshot) {
      compCtx.putImageData(previousSnapshot, 0, 0);
    }
  }

  return {
    width,
    height,
    frames,
    decoder: 'gifuct-js',
    dispose: () => {
      for (const bmp of bitmaps) {
        try {
          bmp.close();
        } catch {
          // Ignore
        }
      }
      bitmaps.length = 0;
      for (const c of fallbackCanvases) {
        c.width = 0;
        c.height = 0;
      }
      fallbackCanvases.length = 0;
      compCanvas.width = 0;
      compCanvas.height = 0;
      patchCanvas.width = 0;
      patchCanvas.height = 0;
    },
  };
}

/**
 * Decodes an animated or static GIF ArrayBuffer completely in the browser.
 * Prefers native ImageDecoder API and falls back cleanly to `gifuct-js`.
 */
export async function decodeGifFrames(buffer: ArrayBuffer): Promise<DecodedGif> {
  try {
    return await decodeWithImageDecoder(buffer);
  } catch {
    return await decodeWithGifuct(buffer);
  }
}

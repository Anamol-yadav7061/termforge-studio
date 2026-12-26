import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Download,
  Pause,
  Play,
  RotateCcw,
  Square,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { UiLanguage } from '../types/config';
import {
  AsciiCell,
  AsciiColorMode,
  AsciiGridMetrics,
  INTRO_DURATION_MS,
  MediaKind,
  buildParticleCells,
  computeGridMetrics,
  detectMediaKind,
  getDefaultColumnsForViewport,
  getSupportedWebmMimeType,
  renderAsciiGridDirect,
  renderParticleFrame,
  sampleSourcePixels,
} from '../utils/asciiParticleEngine';
import { DecodedGif, decodeGifFrames } from '../utils/gifDecoder';

interface AsciiParticleArtProps {
  lang: UiLanguage;
}

const MAX_IMAGE_OR_GIF_BYTES = 15 * 1024 * 1024; // 15 MB
const MAX_VIDEO_BYTES = 80 * 1024 * 1024; // 80 MB
const ACCEPT_ATTR = 'image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm';

const MIN_COLS = 28;
const MAX_COLS_DESKTOP = 140;
const MAX_COLS_MOBILE = 88;

interface ActiveMediaState {
  kind: MediaKind;
  name: string;
  srcW: number;
  srcH: number;
  decoderLabel?: string;
  frameCount?: number;
}

export const AsciiParticleArt: React.FC<AsciiParticleArtProps> = ({ lang }) => {
  const isHi = lang === 'hi';

  // DOM refs (reused across all uploads to avoid leaks/allocations)
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sampleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const gifRef = useRef<DecodedGif | null>(null);
  const objectUrlRef = useRef<string | null>(null);

  // Animation loop refs
  const rafRef = useRef<number | null>(null);
  const loadTokenRef = useRef<number>(0);
  const particlesRef = useRef<AsciiCell[]>([]);
  const metricsRef = useRef<AsciiGridMetrics | null>(null);
  const canvasSizeRef = useRef<{ w: number; h: number }>({ w: 800, h: 460 });
  const introElapsedRef = useRef<number>(0);
  const introSettledRef = useRef<boolean>(false);
  const lastTickRef = useRef<number>(0);
  const gifFrameIdxRef = useRef<number>(0);
  const gifFrameAccumRef = useRef<number>(0);
  const isVisibleRef = useRef<boolean>(true);
  const isTabActiveRef = useRef<boolean>(true);
  const playingRef = useRef<boolean>(true);
  const colorModeRef = useRef<AsciiColorMode>('original');
  const activeMediaRef = useRef<ActiveMediaState | null>(null);
  const columnsRef = useRef<number>(getDefaultColumnsForViewport());

  // Recording refs (WebM for video & GIF)
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordChunksRef = useRef<Blob[]>([]);
  const [canRecordWebm] = useState<boolean>(() => Boolean(getSupportedWebmMimeType()));

  // UI state
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [columns, setColumns] = useState<number>(() => getDefaultColumnsForViewport());
  const [colorMode, setColorMode] = useState<AsciiColorMode>('original');
  const [playing, setPlaying] = useState<boolean>(true);
  const [muted, setMuted] = useState<boolean>(true);
  const [dragging, setDragging] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [recording, setRecording] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [mediaInfo, setMediaInfo] = useState<ActiveMediaState | null>(null);

  // Sync refs with reactive state so the RAF loop always reads fresh values
  useEffect(() => {
    playingRef.current = playing;
  }, [playing]);

  useEffect(() => {
    colorModeRef.current = colorMode;
  }, [colorMode]);

  useEffect(() => {
    columnsRef.current = columns;
  }, [columns]);

  // Track viewport width to limit mobile column slider cap smoothly
  useEffect(() => {
    const onResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (mobile && columnsRef.current > MAX_COLS_MOBILE) {
        setColumns(MAX_COLS_MOBILE);
      }
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const getSampleCtx = (): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null => {
    if (!sampleCanvasRef.current) {
      sampleCanvasRef.current = document.createElement('canvas');
    }
    const ctx = sampleCanvasRef.current.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    return { canvas: sampleCanvasRef.current, ctx };
  };

  /**
   * Stops any active WebM recording cleanly and discards partial blobs if aborting.
   */
  const stopRecording = useCallback((abort = false) => {
    const rec = recorderRef.current;
    if (!rec) return;
    if (abort) {
      rec.ondataavailable = null;
      rec.onstop = null;
      recordChunksRef.current = [];
    }
    if (rec.state !== 'inactive') {
      try {
        rec.stop();
      } catch {
        // Ignore stop errors
      }
    }
    recorderRef.current = null;
    setRecording(false);
  }, []);

  /**
   * Stops the animation loop and releases all decoded frames, video buffers, and object URLs.
   */
  const cleanupActiveMedia = useCallback(() => {
    stopRecording(true);

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    if (videoRef.current) {
      try {
        videoRef.current.pause();
        videoRef.current.removeAttribute('src');
        videoRef.current.load();
      } catch {
        // Ignore
      }
      videoRef.current = null;
    }

    if (gifRef.current) {
      gifRef.current.dispose();
      gifRef.current = null;
    }

    if (imageRef.current) {
      imageRef.current.onload = null;
      imageRef.current.onerror = null;
      imageRef.current = null;
    }

    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }

    particlesRef.current = [];
    metricsRef.current = null;
    introElapsedRef.current = 0;
    introSettledRef.current = false;
    gifFrameIdxRef.current = 0;
    gifFrameAccumRef.current = 0;
    activeMediaRef.current = null;
    setMediaInfo(null);
  }, [stopRecording]);

  /**
   * Resizes the display canvas to match its CSS container and DPR (capped at 2 for mobile speed).
   */
  const measureDisplayCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return null;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = stage.getBoundingClientRect();
    const cssW = Math.max(280, Math.round(rect.width));
    const media = activeMediaRef.current;

    let cssH = Math.round(cssW * 0.56);
    if (media && media.srcW > 0 && media.srcH > 0) {
      const ratio = media.srcH / media.srcW;
      cssH = Math.round(Math.max(240, Math.min(540, cssW * ratio)));
    } else {
      cssH = Math.round(Math.max(240, Math.min(440, cssH)));
    }

    const pxW = Math.round(cssW * dpr);
    const pxH = Math.round(cssH * dpr);

    if (canvas.width !== pxW || canvas.height !== pxH) {
      canvas.width = pxW;
      canvas.height = pxH;
    }
    canvas.style.height = `${cssH}px`;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    canvasSizeRef.current = { w: cssW, h: cssH };
    return { ctx, w: cssW, h: cssH };
  }, []);

  /**
   * Rebuilds grid metrics + particle scatter array from the current first frame source.
   */
  const rebuildParticles = useCallback(
    (resetIntro: boolean) => {
      const media = activeMediaRef.current;
      const sample = getSampleCtx();
      if (!media || !sample) return;

      const measured = measureDisplayCanvas();
      if (!measured) return;

      let source: CanvasImageSource | null = null;
      if (media.kind === 'photo' && imageRef.current) {
        source = imageRef.current;
      } else if (media.kind === 'video' && videoRef.current) {
        source = videoRef.current;
      } else if (media.kind === 'gif' && gifRef.current?.frames[0]) {
        source = gifRef.current.frames[gifFrameIdxRef.current]?.source || gifRef.current.frames[0].source;
      }
      if (!source) return;

      const metrics = computeGridMetrics(
        media.srcW,
        media.srcH,
        measured.w,
        measured.h,
        columnsRef.current
      );
      metricsRef.current = metrics;

      const pixels = sampleSourcePixels(
        sample.canvas,
        sample.ctx,
        source,
        metrics.cols,
        metrics.rows
      );

      particlesRef.current = buildParticleCells(pixels, metrics, measured.w, measured.h);

      if (resetIntro) {
        introElapsedRef.current = 0;
        introSettledRef.current = false;
        gifFrameIdxRef.current = 0;
        gifFrameAccumRef.current = 0;
      }
    },
    [measureDisplayCanvas]
  );

  /**
   * Single unified requestAnimationFrame tick for Photo, Video, and GIF playback.
   */
  const tick = useCallback((now: number) => {
    const canvas = canvasRef.current;
    const media = activeMediaRef.current;
    const metrics = metricsRef.current;
    const ctx = canvas?.getContext('2d');
    const sample = getSampleCtx();

    if (!canvas || !media || !metrics || !ctx || !sample) {
      rafRef.current = null;
      return;
    }

    const dt = lastTickRef.current ? Math.min(80, Math.max(0, now - lastTickRef.current)) : 16;
    lastTickRef.current = now;

    // Pause rendering cleanly when tab is hidden, section is scrolled away, or user paused
    const shouldAdvance = playingRef.current && isVisibleRef.current && isTabActiveRef.current;
    if (shouldAdvance) {
      introElapsedRef.current += dt;
    }

    const { w, h } = canvasSizeRef.current;
    const activeColor = colorModeRef.current;

    if (!introSettledRef.current) {
      // Phase 1: 2.5s smooth ease-out flying-particle intro for every media type
      const { settled } = renderParticleFrame(
        ctx,
        particlesRef.current,
        metrics,
        w,
        h,
        activeColor,
        introElapsedRef.current,
        false
      );

      if (settled) {
        introSettledRef.current = true;
        if (media.kind === 'video' && videoRef.current && playingRef.current) {
          videoRef.current.play().catch(() => {
            // Autoplay fallback handled by Play button
          });
        }
      }
    } else if (media.kind === 'photo') {
      // Phase 2 (Photo): Stay assembled with a very subtle organic shimmer
      renderParticleFrame(
        ctx,
        particlesRef.current,
        metrics,
        w,
        h,
        activeColor,
        introElapsedRef.current,
        true
      );
    } else if (media.kind === 'video' && videoRef.current) {
      // Phase 2 (Video): Sample live video frame directly onto the reusable canvas
      const vid = videoRef.current;
      if (vid.readyState >= 2) {
        const pixels = sampleSourcePixels(
          sample.canvas,
          sample.ctx,
          vid,
          metrics.cols,
          metrics.rows
        );
        renderAsciiGridDirect(ctx, pixels, metrics, w, h, activeColor);
      }
    } else if (media.kind === 'gif' && gifRef.current && gifRef.current.frames.length > 0) {
      // Phase 2 (GIF): Advance frames strictly using each frame's original delay
      const frames = gifRef.current.frames;
      if (shouldAdvance && frames.length > 1) {
        gifFrameAccumRef.current += dt;
        let current = frames[gifFrameIdxRef.current];
        while (gifFrameAccumRef.current >= current.durationMs) {
          gifFrameAccumRef.current -= current.durationMs;
          gifFrameIdxRef.current = (gifFrameIdxRef.current + 1) % frames.length;
          current = frames[gifFrameIdxRef.current];
        }
      }
      const frame = frames[gifFrameIdxRef.current] || frames[0];
      const pixels = sampleSourcePixels(
        sample.canvas,
        sample.ctx,
        frame.source,
        metrics.cols,
        metrics.rows
      );
      renderAsciiGridDirect(ctx, pixels, metrics, w, h, activeColor);
    }

    rafRef.current = requestAnimationFrame(tick);
  }, []);

  const startLoop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
    }
    lastTickRef.current = 0;
    rafRef.current = requestAnimationFrame(tick);
  }, [tick]);

  // Rebuild grid smoothly whenever user adjusts Detail (columns) slider
  useEffect(() => {
    if (!activeMediaRef.current) return;
    rebuildParticles(false);
  }, [columns, rebuildParticles]);

  // Sync video playback state whenever Play/Pause toggles or visibility changes
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !introSettledRef.current) return;
    if (playing && isVisibleRef.current && isTabActiveRef.current) {
      vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  }, [playing]);

  // Sync mute toggle on live video element
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = muted;
    }
  }, [muted]);

  // Auto-pause when tab is hidden OR when this section scrolls out of view
  useEffect(() => {
    const handleVisibility = () => {
      const active = document.visibilityState === 'visible';
      isTabActiveRef.current = active;
      if (!active && videoRef.current) {
        videoRef.current.pause();
      } else if (active && playingRef.current && introSettledRef.current && videoRef.current) {
        videoRef.current.play().catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined' && sectionRef.current) {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          const visible = Boolean(entry?.isIntersecting);
          isVisibleRef.current = visible;
          if (!visible && videoRef.current) {
            videoRef.current.pause();
          } else if (visible && playingRef.current && introSettledRef.current && videoRef.current) {
            videoRef.current.play().catch(() => {});
          }
        },
        { threshold: 0.08 }
      );
      observer.observe(sectionRef.current);
    }

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      observer?.disconnect();
    };
  }, []);

  // Refit canvas cleanly on window resize
  useEffect(() => {
    const onResize = () => {
      if (activeMediaRef.current) {
        rebuildParticles(false);
      }
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, [rebuildParticles]);

  // Release everything when component unmounts
  useEffect(() => {
    return () => {
      loadTokenRef.current += 1;
      cleanupActiveMedia();
    };
  }, [cleanupActiveMedia]);

  /**
   * Loads and validates any Photo (JPG/PNG/WEBP), Video (MP4/WEBM), or GIF completely locally.
   */
  const handleFile = async (file: File) => {
    const kind = detectMediaKind(file);
    if (!kind) {
      setErrorMsg(
        isHi
          ? 'यह फ़ाइल सपोर्ट नहीं है। कृपया JPG, PNG, WEBP, GIF, MP4 या WEBM चुनें।'
          : 'Unsupported file type. Please choose a JPG, PNG, WEBP, GIF, MP4, or WEBM file.'
      );
      return;
    }

    const sizeLimit = kind === 'video' ? MAX_VIDEO_BYTES : MAX_IMAGE_OR_GIF_BYTES;
    if (file.size > sizeLimit) {
      const limitMb = Math.round(sizeLimit / (1024 * 1024));
      setErrorMsg(
        isHi
          ? `फ़ाइल बहुत बड़ी है। कृपया ${limitMb} MB से छोटी फ़ाइल चुनें।`
          : `File is too large. Please keep ${kind === 'video' ? 'videos' : 'images/GIFs'} under ${limitMb} MB.`
      );
      return;
    }

    // Invalidate any in-flight decode and free previous media memory immediately
    const token = ++loadTokenRef.current;
    cleanupActiveMedia();
    setErrorMsg(null);
    setLoading(true);
    setPlaying(true);
    playingRef.current = true;
    setMuted(true);

    try {
      if (kind === 'photo') {
        const url = URL.createObjectURL(file);
        objectUrlRef.current = url;

        const img = new Image();
        img.decoding = 'async';
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error('Invalid image'));
          img.src = url;
        });

        if (token !== loadTokenRef.current) {
          URL.revokeObjectURL(url);
          return;
        }

        imageRef.current = img;
        const info: ActiveMediaState = {
          kind: 'photo',
          name: file.name,
          srcW: img.naturalWidth || img.width,
          srcH: img.naturalHeight || img.height,
        };
        activeMediaRef.current = info;
        setMediaInfo(info);
        rebuildParticles(true);
        startLoop();
      } else if (kind === 'gif') {
        const buffer = await file.arrayBuffer();
        const decoded = await decodeGifFrames(buffer);

        if (token !== loadTokenRef.current) {
          decoded.dispose();
          return;
        }

        gifRef.current = decoded;
        const info: ActiveMediaState = {
          kind: 'gif',
          name: file.name,
          srcW: decoded.width,
          srcH: decoded.height,
          decoderLabel: decoded.decoder,
          frameCount: decoded.frames.length,
        };
        activeMediaRef.current = info;
        setMediaInfo(info);
        rebuildParticles(true);
        startLoop();
      } else {
        const url = URL.createObjectURL(file);
        objectUrlRef.current = url;

        const video = document.createElement('video');
        video.src = url;
        video.loop = true;
        video.muted = true;
        video.playsInline = true;
        video.preload = 'auto';

        await new Promise<void>((resolve, reject) => {
          const onReady = () => {
            cleanupListeners();
            resolve();
          };
          const onErr = () => {
            cleanupListeners();
            reject(new Error('Invalid or unsupported video codec'));
          };
          const cleanupListeners = () => {
            video.removeEventListener('loadeddata', onReady);
            video.removeEventListener('error', onErr);
          };
          video.addEventListener('loadeddata', onReady);
          video.addEventListener('error', onErr);
          video.load();
        });

        if (token !== loadTokenRef.current) {
          video.pause();
          video.removeAttribute('src');
          video.load();
          URL.revokeObjectURL(url);
          return;
        }

        videoRef.current = video;
        const info: ActiveMediaState = {
          kind: 'video',
          name: file.name,
          srcW: video.videoWidth || 640,
          srcH: video.videoHeight || 360,
        };
        activeMediaRef.current = info;
        setMediaInfo(info);
        rebuildParticles(true);
        startLoop();
      }
    } catch {
      if (token === loadTokenRef.current) {
        cleanupActiveMedia();
        setErrorMsg(
          isHi
            ? 'यह फ़ाइल पढ़ी नहीं जा सकी — हो सकता है फ़ाइल खराब हो या ब्राउज़र इस कोडेक को सपोर्ट न करता हो।'
            : 'Could not read this file — it may be corrupted or use an unsupported codec.'
        );
      }
    } finally {
      if (token === loadTokenRef.current) {
        setLoading(false);
      }
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void handleFile(file);
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  };

  const handleReplayIntro = () => {
    if (!activeMediaRef.current) return;
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
    rebuildParticles(true);
    setPlaying(true);
    playingRef.current = true;
    startLoop();
  };

  const handleTogglePlay = () => {
    if (!activeMediaRef.current) return;
    setPlaying((prev) => !prev);
  };

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    const media = activeMediaRef.current;
    if (!canvas || !media) return;

    const baseName = media.name.replace(/\.[^.]+$/, '') || 'ascii-particle';
    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = `${baseName}-ascii.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleToggleWebmRecord = () => {
    const canvas = canvasRef.current;
    const media = activeMediaRef.current;
    if (!canvas || !media || !canRecordWebm) return;

    if (recording) {
      stopRecording(false);
      return;
    }

    const mimeType = getSupportedWebmMimeType();
    if (!mimeType) return;

    try {
      const stream = canvas.captureStream(30);
      const recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: 3_500_000,
      });

      recordChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordChunksRef.current.push(ev.data);
        }
      };
      recorder.onstop = () => {
        const blob = new Blob(recordChunksRef.current, { type: mimeType });
        recordChunksRef.current = [];
        stream.getTracks().forEach((t) => t.stop());
        if (blob.size === 0) return;

        const url = URL.createObjectURL(blob);
        const baseName = media.name.replace(/\.[^.]+$/, '') || 'ascii-particle';
        const link = document.createElement('a');
        link.href = url;
        link.download = `${baseName}-ascii.webm`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      };

      recorder.start();
      recorderRef.current = recorder;
      setRecording(true);
    } catch {
      setErrorMsg(
        isHi
          ? 'इस ब्राउज़र में WebM रिकॉर्डिंग शुरू नहीं हो सकी।'
          : 'Could not start WebM recording in this browser.'
      );
      setRecording(false);
    }
  };

  const maxCols = isMobile ? MAX_COLS_MOBILE : MAX_COLS_DESKTOP;

  return (
    <section
      ref={sectionRef}
      id="ascii-particle-art"
      className="ui-card p-5 sm:p-6 rounded-xl space-y-5"
    >
      {/* Header + Upload Button */}
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[var(--border)]">
        <div className="space-y-1 max-w-2xl">
          <h3
            className="text-lg font-bold text-[var(--text-primary)]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {isHi ? 'ASCII पार्टिकल आर्ट' : 'ASCII Particle Art'}
          </h3>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            {isHi
              ? 'कोई भी फ़ोटो (JPG, PNG, WEBP), वीडियो (MP4, WEBM) या एनिमेटेड GIF चुनें — अक्षर उड़कर आपकी तस्वीर बनाएँगे। सब कुछ केवल आपके ब्राउज़र में होता है।'
              : 'Turn any photo (JPG, PNG, WEBP), video (MP4, WEBM), or animated GIF into colored ASCII art with a flying-particle intro. Everything runs locally in your browser.'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPT_ATTR}
            onChange={handleInputChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="ui-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            {isHi ? 'फ़ाइल अपलोड करें' : 'Upload File'}
          </button>
        </div>
      </div>

      {/* Friendly Error Banner */}
      {errorMsg && (
        <div
          role="alert"
          className="text-xs font-medium text-[var(--text-primary)] bg-[var(--surface-hover)] border border-[var(--accent)] px-3.5 py-2.5 rounded-lg"
        >
          {errorMsg}
        </div>
      )}

      {/* Drag & Drop Stage + Reusable Display Canvas */}
      <div
        ref={stageRef}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`relative rounded-xl overflow-hidden border bg-black transition-colors ${
          dragging ? 'border-[var(--accent)]' : 'border-[var(--border)]'
        }`}
      >
        <canvas
          ref={canvasRef}
          className={`w-full block ${mediaInfo ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
          style={{ height: mediaInfo ? undefined : '240px' }}
        />

        {!mediaInfo && !loading && (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 px-6 text-center cursor-pointer bg-[#000000] hover:bg-[#050505] transition-colors"
          >
            <Upload className="w-6 h-6 text-[#A3A3A3]" />
            <div className="space-y-1">
              <p className="text-sm font-medium text-[#F5F5F5]">
                {dragging
                  ? isHi
                    ? 'फ़ाइल यहाँ छोड़ें'
                    : 'Drop your file here'
                  : isHi
                    ? 'फ़ोटो, वीडियो या GIF यहाँ खींचकर छोड़ें या क्लिक करें'
                    : 'Drag & drop a photo, video, or GIF here — or click to browse'}
              </p>
              <p className="text-[11px] font-mono text-[#A3A3A3]">
                JPG · PNG · WEBP · GIF · MP4 · WEBM
              </p>
            </div>
          </button>
        )}

        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#000000]/90 text-xs font-mono text-[#D4D4D4]">
            {isHi ? 'ब्राउज़र में फ़ाइल प्रोसेस हो रही है...' : 'Decoding media in your browser...'}
          </div>
        )}
      </div>

      {/* Controls Bar */}
      {mediaInfo && (
        <div className="space-y-4 pt-1">
          {/* Quiet Metadata Line */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--text-secondary)]">
            <span className="font-mono text-[var(--text-primary)] truncate max-w-[260px]">
              {mediaInfo.name}
            </span>
            <span aria-hidden="true">·</span>
            <span className="uppercase font-mono">{mediaInfo.kind}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {mediaInfo.srcW}×{mediaInfo.srcH}
            </span>
            {mediaInfo.kind === 'gif' && mediaInfo.frameCount && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {mediaInfo.frameCount} {isHi ? 'फ़्रेम' : 'frames'}
                </span>
                {mediaInfo.decoderLabel && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{mediaInfo.decoderLabel}</span>
                  </>
                )}
              </>
            )}
          </div>

          {/* Playback, Color Mode & Download Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="ui-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap"
              >
                {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {playing ? (isHi ? 'रोकें' : 'Pause') : isHi ? 'चलाएँ' : 'Play'}
              </button>

              <button
                type="button"
                onClick={handleReplayIntro}
                className="ui-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {isHi ? 'इंट्रो दोबारा' : 'Replay Intro'}
              </button>

              {mediaInfo.kind === 'video' && (
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  className="ui-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap"
                >
                  {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  {muted ? (isHi ? 'साउंड चालू करें' : 'Unmute') : isHi ? 'म्यूट करें' : 'Mute'}
                </button>
              )}
            </div>

            {/* Color Mode Segmented Control */}
            <div className="inline-flex items-center gap-1 p-1 ui-surface-muted rounded-lg">
              {(
                [
                  { id: 'original', labelHi: 'असली रंग', labelEn: 'Original' },
                  { id: 'white', labelHi: 'सफ़ेद', labelEn: 'White' },
                  { id: 'matrix', labelHi: 'मैट्रिक्स हरा', labelEn: 'Matrix Green' },
                ] as { id: AsciiColorMode; labelHi: string; labelEn: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setColorMode(opt.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                    colorMode === opt.id
                      ? 'bg-[var(--surface-hover)] text-[var(--text-primary)] border border-[var(--border)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
                  }`}
                >
                  {isHi ? opt.labelHi : opt.labelEn}
                </button>
              ))}
            </div>

            {/* Download Action (PNG for photo, WebM for video/GIF when supported) */}
            {mediaInfo.kind === 'photo' ? (
              <button
                type="button"
                onClick={handleDownloadPng}
                className="ui-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                {isHi ? 'PNG डाउनलोड' : 'Download PNG'}
              </button>
            ) : canRecordWebm ? (
              <button
                type="button"
                onClick={handleToggleWebmRecord}
                className="ui-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
              >
                {recording ? (
                  <>
                    <Square className="w-3.5 h-3.5" />
                    {isHi ? 'रोकें व WEBM सेव करें' : 'Stop & Save WEBM'}
                  </>
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5" />
                    {isHi ? 'WEBM रिकॉर्ड करें' : 'Record WEBM'}
                  </>
                )}
              </button>
            ) : null}
          </div>

          {/* Detail (Columns) Slider */}
          <label className="block space-y-1.5 text-xs text-[var(--text-secondary)] tabular-nums">
            <span className="flex items-center justify-between">
              <span>{isHi ? 'डिटेल (कॉलम संख्या)' : 'Detail (columns)'}</span>
              <span className="font-mono text-[var(--text-primary)]">
                {columns} cols · {Math.round(INTRO_DURATION_MS / 100) / 10}s intro
              </span>
            </span>
            <input
              type="range"
              min={MIN_COLS}
              max={maxCols}
              step={2}
              value={Math.min(columns, maxCols)}
              onChange={(e) => setColumns(Number(e.target.value))}
              className="w-full cursor-pointer"
            />
          </label>
        </div>
      )}
    </section>
  );
};

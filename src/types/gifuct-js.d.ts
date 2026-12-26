declare module 'gifuct-js' {
  export interface ParsedGif {
    lsd: {
      width: number;
      height: number;
      gct?: {
        exists: boolean;
        resolution: number;
        sort: boolean;
        size: number;
      };
      backgroundColorIndex: number;
      pixelAspectRatio: number;
    };
    gct?: [number, number, number][];
    frames: unknown[];
  }

  export interface ParsedFrame {
    dims: {
      width: number;
      height: number;
      top: number;
      left: number;
    };
    /** Delay in milliseconds */
    delay: number;
    /** 0/1 = do not dispose, 2 = restore to background, 3 = restore to previous */
    disposalType: number;
    /** RGBA pixel buffer for this frame patch */
    patch: Uint8ClampedArray;
    transparentIndex?: number;
    colorTable?: [number, number, number][];
    pixels: number[];
  }

  export function parseGIF(arrayBuffer: ArrayBuffer): ParsedGif;
  export function decompressFrames(gif: ParsedGif, buildImagePatches: boolean): ParsedFrame[];
}

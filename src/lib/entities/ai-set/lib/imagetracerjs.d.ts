// imagetracerjs(Unlicense)는 타입을 싣지 않는다. 무늬가 쓰는 함수만 적는다.
declare module "imagetracerjs" {
  interface TracerImage {
    width: number;
    height: number;
    data: Uint8ClampedArray;
  }
  interface TracerColor {
    r: number;
    g: number;
    b: number;
    a: number;
  }
  interface TracerOptions {
    ltres?: number;
    qtres?: number;
    pathomit?: number;
    rightangleenhance?: boolean;
    colorsampling?: 0 | 1 | 2;
    numberofcolors?: number;
    pal?: TracerColor[];
    mincolorratio?: number;
    colorquantcycles?: number;
    layering?: 0 | 1;
    strokewidth?: number;
    linefilter?: boolean;
    scale?: number;
    roundcoords?: number;
    viewbox?: boolean;
    desc?: boolean;
    blurradius?: number;
    blurdelta?: number;
  }
  const tracer: {
    imagedataToSVG(image: TracerImage, options?: TracerOptions): string;
  };
  export default tracer;
}

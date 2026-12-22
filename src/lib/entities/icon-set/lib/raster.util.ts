import { svgBox } from "./compose.util.js";

/** 그림으로 복사할 때 긴 변의 픽셀 수. 발표 화면을 가득 채워도 흐리지 않다. */
const longSide = 1024;

/** SVG를 바탕이 투명한 PNG로 그린다. SVG를 받지 않는 앱(메신저, 문서, Google Slides)에 붙여 넣을 때 쓴다. */
export async function pngOfSvg(svg: string, long = longSide): Promise<Blob> {
  const { width, height } = svgBox(svg);
  const ratio = long / Math.max(width, height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const image = new Image(canvas.width, canvas.height);
  // 작은 크기로 그린 뒤 늘리지 않게, SVG가 말하는 크기부터 키운다.
  const large = svg
    .replace(/(<svg\b[^>]*?\swidth=")[\d.]+/, `$1${canvas.width}`)
    .replace(/(<svg\b[^>]*?\sheight=")[\d.]+/, `$1${canvas.height}`);
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(large)}`;
  await image.decode();
  canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => {
    canvas.toBlob((png) => (png ? resolve(png) : reject(new Error("png"))), "image/png");
  });
}

// 브라우저에서 PNG를 픽셀로 풀고 다시 묶는다. 캔버스를 쓰므로 작업창과 공유 페이지에서만 부른다.
import type { Pixels } from "./image.util.js";

function canvasOf(width: number, height: number): CanvasRenderingContext2D {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("그림을 다듬을 캔버스를 열지 못했습니다.");
  return context;
}

/** PNG(Blob)를 픽셀로 푼다. */
export async function decodePng(blob: Blob): Promise<Pixels> {
  const bitmap = await createImageBitmap(blob);
  const context = canvasOf(bitmap.width, bitmap.height);
  context.drawImage(bitmap, 0, 0);
  bitmap.close();
  const image = context.getImageData(0, 0, context.canvas.width, context.canvas.height);
  return { data: image.data, width: image.width, height: image.height };
}

/** 픽셀을 PNG(Blob)로 묶는다. 투명한 곳은 그대로 투명하다. */
export async function encodePng(pixels: Pixels): Promise<Blob> {
  const context = canvasOf(pixels.width, pixels.height);
  context.putImageData(new ImageData(new Uint8ClampedArray(pixels.data), pixels.width), 0, 0);
  return new Promise((resolve, reject) => {
    context.canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("PNG를 만들지 못했습니다."))),
      "image/png",
    );
  });
}

/** Blob을 base64로(머리 `data:…,` 없이). PowerPoint에 그림으로 넣을 때 쓴다. */
export async function base64Of(blob: Blob): Promise<string> {
  const url = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      typeof reader.result === "string"
        ? resolve(reader.result)
        : reject(new Error("그림을 읽지 못했습니다."));
    reader.onerror = () => reject(reader.error ?? new Error("그림을 읽지 못했습니다."));
    reader.readAsDataURL(blob);
  });
  return url.slice(url.indexOf(",") + 1);
}

/** 그림 파일을 base64로(`data:` 머리 없이). Office.js가 이 꼴을 받는다. */
export function base64Of(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const url = reader.result as string;
      resolve(url.slice(url.indexOf(",") + 1));
    };
    reader.onerror = () => reject(reader.error ?? new Error("read"));
    reader.readAsDataURL(file);
  });
}

/** 그림 파일의 크기(px). */
export async function sizeOf(file: Blob): Promise<{ width: number; height: number }> {
  const bitmap = await createImageBitmap(file);
  const { width, height } = bitmap;
  bitmap.close();
  return { width, height };
}

/** 사진의 오른쪽 아래에 출처를 작게 적는다. */
export async function withCredit(file: Blob, credit: string): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const { width, height } = bitmap;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d")!;
  context.drawImage(bitmap, 0, 0);
  bitmap.close();
  const size = Math.max(12, Math.round(Math.min(width, height) * 0.026));
  const pad = Math.round(size * 0.5);
  context.font = `${size}px "IBM Plex Sans KR", "Malgun Gothic", "Apple SD Gothic Neo", sans-serif`;
  context.textBaseline = "middle";
  const wide = context.measureText(credit).width + pad * 2;
  const tall = size + pad * 2;
  context.fillStyle = "rgb(0 0 0 / 0.55)";
  context.fillRect(width - wide, height - tall, wide, tall);
  context.fillStyle = "#fff";
  context.fillText(credit, width - wide + pad, height - tall / 2);
  return new Promise((resolve, reject) => {
    canvas.toBlob((made) => (made ? resolve(made) : reject(new Error("jpeg"))), "image/jpeg", 0.92);
  });
}

/** 가운데를 남기고 `ratio`(가로÷세로)로 자른다. 거의 같으면 그대로 준다. */
export async function cropTo(file: Blob, ratio: number): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const { width, height } = bitmap;
  const wide = Math.min(width, height * ratio);
  const tall = Math.min(height, width / ratio);
  if (width - wide < 2 && height - tall < 2) {
    bitmap.close();
    return file;
  }
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(wide);
  canvas.height = Math.round(tall);
  canvas
    .getContext("2d")!
    .drawImage(
      bitmap,
      (width - wide) / 2,
      (height - tall) / 2,
      wide,
      tall,
      0,
      0,
      canvas.width,
      canvas.height,
    );
  bitmap.close();
  const type = file.type === "image/png" ? "image/png" : "image/jpeg";
  return new Promise((resolve, reject) => {
    canvas.toBlob((made) => (made ? resolve(made) : reject(new Error("crop"))), type, 0.92);
  });
}

/** 그림을 PNG로 바꾼다. 클립보드는 PNG만 받는다. */
export async function pngOf(file: Blob): Promise<Blob> {
  if (file.type === "image/png") return file;
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0);
  bitmap.close();
  return new Promise((resolve, reject) => {
    canvas.toBlob((png) => (png ? resolve(png) : reject(new Error("png"))), "image/png");
  });
}

export const styles = [
  "Auto",
  "Cinematic",
  "Vintage Film",
  "Minimalist",
  "Anime",
  "Abstract",
] as const;

export async function generateCover(
  style: string,
  title: string,
  mood: string,
) {
  const response = await fetch("/api/cover", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ style, title, mood }),
    signal: AbortSignal.timeout(100000),
  });
  if (!response.ok) {
    const err = await response.json().catch(() => null);
    throw Error(
      typeof err?.detail === "string"
        ? err.detail
        : "Cover generation failed. Your current cover is unchanged.",
    );
  }
  const image = await createImageBitmap(await response.blob());
  try {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 640;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, 640, 640);
    const side = Math.min(image.width, image.height);
    ctx.drawImage(
      image,
      (image.width - side) / 2,
      (image.height - side) / 2,
      side,
      side,
      0,
      0,
      640,
      640,
    );
    return jpeg(canvas);
  } finally {
    image.close();
  }
}
export function jpeg(canvas: HTMLCanvasElement) {
  for (const quality of [0.94, 0.88, 0.8, 0.7, 0.55, 0.4, 0.25]) {
    const url = canvas.toDataURL("image/jpeg", quality);
    if (
      url.startsWith("data:image/jpeg;base64,") &&
      url.split(",")[1].length <= 256000
    )
      return url;
  }
  throw Error("Could not fit this image into Spotify's upload limit.");
}

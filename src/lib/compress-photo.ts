import { MAX_PHOTO_CHARS } from "./report-rules";

/** Shrinks a camera photo to a small JPEG in the browser before upload. */
export async function compressPhoto(file: File): Promise<string> {
  // "from-image" keeps phone photos the right way up.
  const image = await createImageBitmap(file, { imageOrientation: "from-image" });
  const canvas = document.createElement("canvas");

  try {
    for (const size of [1280, 960, 640]) {
      const scale = Math.min(1, size / Math.max(image.width, image.height));
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));

      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas is not available");
      // JPEG has no transparency, so paint white behind the image.
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);

      const data = canvas.toDataURL("image/jpeg", 0.7);
      if (data.length <= MAX_PHOTO_CHARS) return data;
    }
    throw new Error("Photo is still too large");
  } finally {
    image.close();
  }
}

const MAX = 2000;

/** The browser can't read the file, as is usual for TIFF and HEIC. */
export class UnsupportedImage extends Error {}

/**
 * Makes a JPEG of at most 2000 pixels. Drawing it anew also leaves out what
 * the camera stored in the file, such as where the picture was taken.
 */
export async function resizeImage(file: File): Promise<Blob> {
  const image = await createImageBitmap(file, {
    imageOrientation: "from-image",
  }).catch(() => {
    throw new UnsupportedImage();
  });
  const scale = Math.min(1, MAX / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const context = canvas.getContext("2d")!;
  // JPEG has no transparency.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("No image"))),
      "image/jpeg",
      0.85
    )
  );
}

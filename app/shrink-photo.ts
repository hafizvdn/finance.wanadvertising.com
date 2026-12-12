// Browser-only. Shrink phone photos (often 3-8 MB) to ~200 KB JPEG before upload, to fit free storage.
async function compressImage(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  const img = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.75));
  return blob ? new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }) : file;
}

/** Replace the input's chosen photo with a smaller copy. */
export async function shrinkPhotoInput(input: HTMLInputElement) {
  const file = input.files?.[0];
  if (!file) return;
  try {
    const dt = new DataTransfer();
    dt.items.add(await compressImage(file));
    input.files = dt.files;
  } catch {
    // Unsupported format (e.g. HEIC on some browsers): upload as-is, server enforces the size limit.
  }
}

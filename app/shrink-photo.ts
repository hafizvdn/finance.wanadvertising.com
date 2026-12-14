// Browser-only. Shrink phone photos (often 3-8 MB) to ~200 KB JPEG before upload, to fit free storage.
async function compressImage(file: File, maxSide: number): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  const img = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.75));
  return blob ? new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }) : file;
}

/** Replace the input's chosen photo with a smaller copy. */
// 1600 px keeps receipt text readable; profile photos pass 400 (shown at ~80 px), ~40 KB.
export async function shrinkPhotoInput(input: HTMLInputElement, maxSide = 1600) {
  const file = input.files?.[0];
  if (!file) return;
  try {
    const dt = new DataTransfer();
    dt.items.add(await compressImage(file, maxSide));
    input.files = dt.files;
  } catch {
    // Unsupported format (e.g. HEIC on some browsers): upload as-is, server enforces the size limit.
  }
}

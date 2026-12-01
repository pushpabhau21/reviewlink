"use client";

export async function prepareLogo(file: File): Promise<string> {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) throw new Error("Choose a PNG, JPG or WEBP image.");
  if (file.size > 2 * 1024 * 1024) throw new Error("Choose an image smaller than 2 MB.");
  const bitmap = await createImageBitmap(file).catch(() => { throw new Error("We couldn't read that image. Please choose another."); });
  const canvas = document.createElement("canvas");
  canvas.width = 256; canvas.height = 256;
  const context = canvas.getContext("2d");
  if (!context) { bitmap.close(); throw new Error("Image resizing isn't available in this browser."); }
  const side = Math.min(bitmap.width, bitmap.height);
  context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, 256, 256);
  bitmap.close();
  let output = "";
  for (let quality = .88; quality >= .38; quality -= .1) {
    output = canvas.toDataURL("image/webp", quality);
    if (Math.ceil((output.split(",")[1].length * 3) / 4) <= 60 * 1024) return output;
  }
  // Some browsers do not encode WebP; JPEG is a safe, compact fallback.
  context.globalCompositeOperation = "destination-over";
  context.fillStyle = "white"; context.fillRect(0, 0, 256, 256);
  output = canvas.toDataURL("image/jpeg", .72);
  if (Math.ceil((output.split(",")[1].length * 3) / 4) > 60 * 1024) throw new Error("That logo is still too large. Try a simpler image.");
  return output;
}

import "server-only";
import QRCode from "qrcode";
import sharp from "sharp";

export async function qrPng(link: string, size = 1024) {
  const png = await QRCode.toBuffer(link, { type: "png", width: size, margin: 4, errorCorrectionLevel: "H", color: { dark: "#292337", light: "#ffffff" } });
  // qrcode can round down a pixel at some module counts. Keep exact download dimensions.
  return sharp(png).resize(size, size, { kernel: "nearest" }).png().toBuffer();
}
export async function qrSvg(link: string, size = 1024) {
  return QRCode.toString(link, { type: "svg", width: size, margin: 4, errorCorrectionLevel: "H", color: { dark: "#292337", light: "#ffffff" } });
}

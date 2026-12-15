import type { Currency } from "./categories";

/** Resize an image in the browser to keep uploads small and fast. */
export async function resizeImage(file: File, maxSide = 1280, quality = 0.85): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" } as ImageBitmapOptions);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, w, h);
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", quality));
    return blob ?? file;
  } catch {
    return file;
  }
}

const SYMBOL: Record<Currency, string> = { UZS: "so'm", USD: "$", EUR: "€", RUB: "₽" };

export function formatMoney(uzs: number, currency: Currency, rates: Record<string, number>): string {
  const v = currency === "UZS" ? uzs : uzs / (rates[currency] || 1);
  if (currency === "UZS") return `${Math.round(v).toLocaleString("ru-RU").replace(/,/g, " ")} ${SYMBOL.UZS}`;
  const rounded = v >= 5 ? Math.round(v) : Math.max(0.5, Math.round(v * 2) / 2);
  return currency === "RUB" ? `${rounded.toLocaleString("ru-RU")} ${SYMBOL.RUB}` : `${SYMBOL[currency]}${rounded}`;
}

export function formatUzs(uzs: number) {
  return `${Math.round(uzs).toLocaleString("ru-RU")} so'm`;
}

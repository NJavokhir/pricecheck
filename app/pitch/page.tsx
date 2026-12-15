import type { Metadata } from "next";
import QRCode from "qrcode";
import { Deck } from "@/components/pitch/deck";
import media from "@/content/pitch-media.json";
import "./pitch.css";

export const metadata: Metadata = {
  title: "PriceCheck",
  robots: { index: false, follow: false },
};

const SITE = "https://pricecheckuz.vercel.app";

export default async function PitchPage() {
  const qr = await QRCode.toString(SITE, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#0b1f5c", light: "#ffffff" } });
  return <Deck photos={media.collect as string[]} videos={media.videos as string[]} qr={qr} site={SITE.replace("https://", "")} />;
}

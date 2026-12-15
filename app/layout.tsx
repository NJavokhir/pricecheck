import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { cookies } from "next/headers";
import "./globals.css";
import { I18nProvider } from "@/components/i18n-provider";
import { LANGS, type Lang } from "@/lib/i18n";
import { CURRENCIES, type Currency } from "@/lib/categories";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin", "cyrillic"] });

export const metadata: Metadata = {
  title: "PriceCheck — fair souvenir prices in Uzbekistan",
  description: "Snap a souvenir and get a fair local price range, negotiation tips and similar items.",
  applicationName: "PriceCheck",
  appleWebApp: { capable: true, title: "PriceCheck", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1f6f8b",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const store = await cookies();
  const langCookie = store.get("lang")?.value as Lang | undefined;
  const lang: Lang = langCookie && LANGS.includes(langCookie) ? langCookie : "en";
  const curCookie = store.get("currency")?.value as Currency | undefined;
  const currency: Currency = curCookie && CURRENCIES.includes(curCookie) ? curCookie : "USD";

  return (
    <html lang={lang} className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <I18nProvider initialLang={lang} initialCurrency={currency}>
          {children}
        </I18nProvider>
      </body>
    </html>
  );
}

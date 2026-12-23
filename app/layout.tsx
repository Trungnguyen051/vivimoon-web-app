import type { Metadata } from "next";
import { GoogleAnalytics } from "@next/third-parties/google";
import { CartHydrator } from "@/features/cart/cart-hydrator";
import { utmAvo, mightyWings, beVietnamPro } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "Vivimoon — High-Quality Contact Lenses",
  description: "Shop premium daily, monthly, and colored contact lenses at Vivimoon.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${utmAvo.variable} ${mightyWings.variable} ${beVietnamPro.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <CartHydrator />
        {children}
        {process.env.NEXT_PUBLIC_GA_ID ? <GoogleAnalytics gaId={process.env.NEXT_PUBLIC_GA_ID} /> : null}
      </body>
    </html>
  );
}

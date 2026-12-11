import type {Metadata, Viewport} from "next";
import {Inter} from "next/font/google";
import "./globals.css";

const ui = Inter({subsets: ["latin"], variable: "--font-ui"});

const description = "Record five seconds through a camera effect and get the clip back. Built on Rendermate.";

export const metadata: Metadata = {
  metadataBase: new URL("https://booth.rendermate.com"),
  title: "Kiwi Booth",
  description,
  icons: {icon: "/kiwi.png", apple: "/kiwi.png"},
  openGraph: {
    type: "website",
    url: "/",
    siteName: "Kiwi Booth",
    title: "Kiwi Booth",
    description,
    images: [{url: "/og.png", width: 1200, height: 630, alt: "Kiwi Booth's grid of nine camera effects"}],
  },
  twitter: {card: "summary_large_image", title: "Kiwi Booth", description, images: ["/og.png"]},
};

export const viewport: Viewport = {themeColor: "#121214", width: "device-width", initialScale: 1};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="en" className={ui.variable}>
      <body>{children}</body>
    </html>
  );
}

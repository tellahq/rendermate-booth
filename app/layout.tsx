import type {Metadata, Viewport} from "next";
import {Inter} from "next/font/google";
import "./globals.css";

const ui = Inter({subsets: ["latin"], variable: "--font-ui"});

export const metadata: Metadata = {
  title: "Kiwi Booth",
  description: "Record five seconds through a camera effect and get the clip back. Built on Rendermate.",
  icons: {icon: "/kiwi.png"},
};

export const viewport: Viewport = {themeColor: "#121214", width: "device-width", initialScale: 1};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="en" className={ui.variable}>
      <body>{children}</body>
    </html>
  );
}

import type {Metadata, Viewport} from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kiwi Booth",
  description: "Record five seconds of yourself and get a styled video back. Built on Rendermate.",
  icons: {icon: "/kiwi.png"},
};

export const viewport: Viewport = {themeColor: "#1a1420", width: "device-width", initialScale: 1};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

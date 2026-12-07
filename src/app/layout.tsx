import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro, Dancing_Script } from "next/font/google";
import Providers from "@/components/Providers";
import "./globals.css";

/* Font chữ viết tay cho tiêu đề — hỗ trợ đầy đủ dấu tiếng Việt */
const fontHand = Dancing_Script({
  variable: "--font-hand",
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

/* Font sans hiện đại cho nội dung — hỗ trợ đầy đủ dấu tiếng Việt */
const fontBody = Be_Vietnam_Pro({
  variable: "--font-body",
  subsets: ["vietnamese", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Món quà Giáng Sinh 2026",
  description: "Một món quà nhỏ, dành cho một người rất đặc biệt.",
};

export const viewport: Viewport = {
  themeColor: "#0b1026",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={`${fontHand.variable} ${fontBody.variable}`}>
      <body className="antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

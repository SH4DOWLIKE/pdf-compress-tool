import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "PDFPress — 在线 PDF 压缩工具",
  description: "免费在线 PDF 压缩工具。无水印、无限制、浏览器端加密处理，文件不会上传到服务器。",
  keywords: ["PDF压缩", "PDF压缩工具", "在线PDF", "压缩PDF", "免费PDF工具"],
  openGraph: {
    title: "PDFPress — 在线 PDF 压缩工具",
    description: "免费在线 PDF 压缩，浏览器端处理，文件不上传服务器，安全无忧。",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased dark`}>
      <body className="min-h-full flex flex-col">
        {children}
      </body>
    </html>
  );
}

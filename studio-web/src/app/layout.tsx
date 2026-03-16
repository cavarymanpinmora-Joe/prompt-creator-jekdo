import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Video Automation Studio",
  description: "AI-powered video content creation studio",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="th" className="dark">
      <body className={`${inter.className} bg-[#0a0a1a] text-white`}>
        {children}
      </body>
    </html>
  );
}

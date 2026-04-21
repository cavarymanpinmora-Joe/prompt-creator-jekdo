import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Sidebar from "@/components/Sidebar";
import dynamic from "next/dynamic";

const RenderPollingProvider = dynamic(() => import("@/components/RenderPollingProvider"), { ssr: false });
const RenderToastOverlay = dynamic(() => import("@/components/RenderToastOverlay"), { ssr: false });

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Video Automation Studio",
  description: "AI-powered video content creation suite",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="th" className="dark">
      <body className={`${inter.className} bg-[#0a0a1a] text-white`}>
        {/* Sidebar layout: flex row, sidebar fixed left, content scrolls right */}
        <RenderPollingProvider />
        <RenderToastOverlay />
        <div className="flex min-h-screen">
          <Sidebar />
          <main className="flex-1 min-w-0 overflow-y-auto">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}

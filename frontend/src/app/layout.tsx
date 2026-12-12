import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";

export const metadata: Metadata = {
  title: "VNOI Online Judge & AI Arena",
  description:
    "Hệ thống chấm bài Competitive Programming (VNOJ) và Đấu trường AI Arena (Public/Private Leaderboard & Normalization)",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body className="min-h-screen flex flex-col bg-[#f8f8f8] text-[#222222]">
        <Navbar />
        <main className="flex-1 w-full">{children}</main>
        <footer className="bg-[#1b1c1d] text-gray-400 text-xs py-5 mt-12 border-t border-gray-800">
          <div className="max-w-[1200px] mx-auto px-4 flex flex-wrap items-center justify-between gap-2">
            <div>© 2026 VNOI Online Judge &amp; AI Arena — All Rights Reserved</div>
            <div className="flex gap-4">
              <span>CP Judge (ICPC/IOI)</span>
              <span>•</span>
              <span>AI Arena (Public/Private &amp; Normalization)</span>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}

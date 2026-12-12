import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";

export const metadata: Metadata = {
  title: "VNOI Arena — CP Online Judge & AI Competition Platform",
  description: "Nền tảng thi đấu Competitive Programming và AI Arena (Public/Private Leaderboard & Normalization)",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8">{children}</main>
        <footer className="border-t border-slate-800 py-5 text-center text-xs text-slate-500">
          VNOI Arena • CP Online Judge + Kaggle-style AI Arena • Deployed on Free Cloud Stack
        </footer>
      </body>
    </html>
  );
}

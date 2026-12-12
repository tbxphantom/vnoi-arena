"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { clearAuth, getStoredUser, UserInfo } from "@/lib/api";
import { LogOut, Moon, Sun } from "lucide-react";

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<UserInfo | null>(null);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const sync = () => setUser(getStoredUser());
    sync();
    window.addEventListener("vnoi-auth-change", sync);
    const savedTheme = localStorage.getItem("vnoi_theme");
    if (savedTheme === "dark") {
      document.documentElement.classList.add("dark");
      setDark(true);
    }
    return () => window.removeEventListener("vnoi-auth-change", sync);
  }, []);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("vnoi_theme", next ? "dark" : "light");
    window.dispatchEvent(new Event("vnoi-theme-change"));
  };

  const isAI = pathname.startsWith("/ai");

  const navLink = (href: string, label: string, accent = "#1ba94c") => {
    const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
    return (
      <Link
        href={href}
        style={active ? { borderBottom: `5px solid ${accent}` } : undefined}
        className={`h-14 px-3 flex items-center text-[12.5px] font-semibold uppercase tracking-wide whitespace-nowrap transition ${
          active
            ? "text-white bg-white/10"
            : "text-gray-300 hover:text-white hover:bg-white/5 border-b-[5px] border-transparent"
        }`}
      >
        {label}
      </Link>
    );
  };

  return (
    <header
      className={`sticky top-0 z-50 h-14 shadow-sm transition-colors ${
        isAI ? "bg-[#133046]" : "bg-[#231f20]"
      }`}
    >
      <div className="max-w-[1200px] mx-auto px-4 h-full flex items-center justify-between gap-2">
        <div className="flex items-center h-full gap-3 overflow-x-auto">
          <Link href="/" className="flex items-center gap-2 pr-2 shrink-0">
            <div className="grid grid-cols-2 gap-0.5 w-6 h-6">
              <span className="bg-[#1ba94c] rounded-[1px]" />
              <span className="bg-[#2185d0] rounded-[1px]" />
              <span className="bg-[#f2711c] rounded-[1px]" />
              <span className="bg-[#db2828] rounded-[1px]" />
            </div>
            <div className="leading-none">
              <div className="text-white font-extrabold text-[15px] tracking-tight">
                {isAI ? "AI ARENA" : "VNOI"}
              </div>
              <div className="text-[10px] text-gray-300 tracking-wider uppercase">
                {isAI ? "benchmark hub" : "online judge"}
              </div>
            </div>
          </Link>

          <nav className="flex items-center h-full">
            {navLink("/", "Home")}
            {navLink("/cp", "Problems")}
            {navLink("/submissions", "Submissions")}
            {navLink("/contests", "Contests")}
            {navLink("/ai", "AI Arena", "#2185d0")}
            {navLink("/users", "Users")}
            {user?.role === "ADMIN" && navLink("/admin", "Admin", "#f2711c")}
          </nav>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={toggleTheme}
            className="p-2 rounded text-gray-300 hover:text-white hover:bg-white/10 transition"
            title={dark ? "Chuyển Light Mode" : "Chuyển Dark Mode"}
          >
            {dark ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4" />}
          </button>

          {user ? (
            <div className="flex items-center gap-2">
              <Link
                href="/users"
                className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-white transition"
              >
                <span className="w-2.5 h-2.5 rounded-full bg-[#1ba94c]" />
                <span className="font-bold text-[13px]">{user.username}</span>
                <span className="text-[11px] text-gray-300 hidden sm:inline">({user.rating})</span>
              </Link>
              <button
                onClick={() => {
                  clearAuth();
                  router.push("/");
                }}
                className="p-1.5 text-gray-300 hover:text-white hover:bg-white/10 rounded transition"
                title="Đăng xuất"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="px-3 py-1.5 rounded bg-[#2185d0] hover:bg-[#1678c2] text-white text-xs font-bold transition"
            >
              Log in / Sign up
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

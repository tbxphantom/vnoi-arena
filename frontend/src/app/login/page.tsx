"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, setAuth } from "@/lib/api";
import { User, Mail, Lock } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const path = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const body = mode === "login" ? { username, password } : { username, email, password };
      const data = await apiFetch(path, {
        method: "POST",
        body: JSON.stringify(body),
      });
      setAuth(data.access_token, data.user);
      router.push("/");
    } catch (err: any) {
      setError(err.message || "Có lỗi xảy ra");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-12 px-4">
      <div className="arena-card overflow-hidden">
        <div className="arena-hero-bg px-6 py-5 text-white text-center">
          <h1 className="text-xl font-extrabold">
            {mode === "login" ? "Đăng nhập VNOI Arena" : "Đăng ký tài khoản mới"}
          </h1>
          <p className="text-xs text-blue-200 mt-1">
            Một tài khoản dùng chung cho cả CP Judge và AI Arena
          </p>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-2 rounded bg-gray-100 p-1 border border-gray-200">
            <button
              onClick={() => setMode("login")}
              className={`py-1.5 rounded text-sm font-bold transition ${
                mode === "login" ? "bg-white text-[#133046] shadow-sm" : "text-gray-500"
              }`}
            >
              Log in
            </button>
            <button
              onClick={() => setMode("register")}
              className={`py-1.5 rounded text-sm font-bold transition ${
                mode === "register" ? "bg-white text-[#133046] shadow-sm" : "text-gray-500"
              }`}
            >
              Sign up
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative">
              <User className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 border border-gray-300 rounded text-sm focus:outline-none focus:border-[#2185d0]"
                placeholder={mode === "login" ? "Username hoặc Email" : "Username"}
              />
            </div>

            {mode === "register" && (
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 border border-gray-300 rounded text-sm focus:outline-none focus:border-[#2185d0]"
                  placeholder="Email address"
                />
              </div>
            )}

            <div className="relative">
              <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 border border-gray-300 rounded text-sm focus:outline-none focus:border-[#2185d0]"
                placeholder="Password"
              />
            </div>

            {error && (
              <div className="p-2.5 rounded bg-red-50 border border-red-300 text-red-700 text-xs font-medium">
                {error}
              </div>
            )}

            <button
              disabled={loading}
              type="submit"
              className="w-full py-2.5 rounded bg-[#2185d0] hover:bg-[#1678c2] disabled:opacity-50 text-white font-bold text-sm transition"
            >
              {loading ? "Đang xử lý..." : mode === "login" ? "Log in" : "Create account"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

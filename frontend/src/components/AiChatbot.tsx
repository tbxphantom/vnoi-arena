"use client";

import { useState, useRef, useEffect } from "react";
import { usePathname } from "next/navigation";
import { apiFetch } from "@/lib/api";
import MarkdownMath from "@/components/MarkdownMath";
import { MessageSquare, X, Send, Sparkles, Loader2 } from "lucide-react";

interface Msg {
  role: "user" | "assistant";
  content: string;
}

const QUICK_PROMPTS = [
  "Viết code Python baseline cho bài MNIST",
  "Giải thích Public/Private Test và công thức Norm điểm 0-100",
  "Cách tối ưu thời gian chạy C++17 trên CP Judge",
];

export default function AiChatbot() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: "assistant",
      content:
        "Xin chào! Mình là trợ lý **VNOI AI Assistant** (`gpt-6-luna`). Bạn cần mình hỗ trợ viết baseline MNIST, giải thích đề bài CP/AI hay công thức chuẩn hóa điểm không?",
    },
  ]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const nextMsgs: Msg[] = [...messages, { role: "user", content: trimmed }];
    setMessages(nextMsgs);
    setInput("");
    setLoading(true);

    try {
      const res = await apiFetch<{ model: string; reply: string }>("/api/chat", {
        method: "POST",
        body: JSON.stringify({
          messages: nextMsgs,
          context: `URL path: ${pathname}`,
        }),
      });
      setMessages([...nextMsgs, { role: "assistant", content: res.reply }]);
    } catch (e: any) {
      setMessages([
        ...nextMsgs,
        {
          role: "assistant",
          content: `⚠️ Không thể kết nối tới model \`gpt-6-luna\`: ${e.message || "Lỗi mạng"}`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open ? (
        <div className="w-[360px] sm:w-[410px] h-[520px] flex flex-col bg-[var(--bg-surface)] border border-[var(--border-color)] shadow-2xl rounded-md overflow-hidden">
          {/* Header */}
          <div className="bg-[#133046] text-white px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#1ba94c]" />
              <div>
                <div className="font-bold text-sm leading-tight">VNOI AI Assistant</div>
                <div className="text-[10.5px] text-blue-200 font-mono">Model: gpt-6-luna</div>
              </div>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="p-1 text-gray-300 hover:text-white rounded hover:bg-white/10"
              title="Đóng"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[var(--bg-subtle)] text-[13px]">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[88%] px-3 py-2 rounded ${
                    m.role === "user"
                      ? "bg-[#2366a8] text-white"
                      : "bg-[var(--bg-surface)] border border-[var(--border-color)] text-[var(--text-main)]"
                  }`}
                >
                  {m.role === "assistant" ? (
                    <MarkdownMath content={m.content} />
                  ) : (
                    <div className="whitespace-pre-wrap">{m.content}</div>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#2366a8]" />
                <span>gpt-6-luna đang trả lời...</span>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Quick prompts */}
          {messages.length <= 2 && (
            <div className="px-3 py-2 bg-[var(--bg-surface)] border-t border-[var(--border-color)] flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  onClick={() => sendMessage(q)}
                  className="text-[11px] px-2 py-1 rounded border border-[var(--border-color)] bg-[var(--bg-subtle)] hover:border-[#2366a8] text-left transition"
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="p-2.5 bg-[var(--bg-surface)] border-t border-[var(--border-color)] flex gap-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Hỏi về bài MNIST, CP, metric..."
              className="flex-1 px-3 py-1.5 text-xs border border-[var(--border-color)] rounded bg-[var(--bg-subtle)] focus:outline-none focus:border-[#2366a8]"
            />
            <button
              disabled={loading || !input.trim()}
              type="submit"
              className="px-3 py-1.5 rounded bg-[#2366a8] hover:bg-[#194d80] disabled:opacity-50 text-white"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#133046] hover:bg-[#1b4361] text-white shadow-lg border border-white/15 text-xs font-bold transition"
        >
          <MessageSquare className="w-4 h-4 text-[#1ba94c]" />
          <span>AI Assistant (gpt-6-luna)</span>
        </button>
      )}
    </div>
  );
}

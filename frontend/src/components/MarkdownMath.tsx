"use client";

import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";

export default function MarkdownMath({ content }: { content: string }) {
  return (
    <div className="md-prose text-[15px] leading-relaxed">
      <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>
        {content || ""}
      </ReactMarkdown>
    </div>
  );
}

/**
 * RichContent — Renders Markdown with full LaTeX support.
 * Uses react-markdown + remark-math + rehype-katex.
 * Drop this anywhere to render user/AI text with math, code, and formatting.
 */

import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import remarkGfm from "remark-gfm";
import rehypeKatex from "rehype-katex";
import { cn } from "@/lib/cn";

interface RichContentProps {
  readonly content: string;
  readonly className?: string;
}

/**
 * Normalize math delimiters before rendering.
 * Converts \[...\] to $$...$$ and \(...\) to $...$ for remark-math compatibility.
 */
function normalizeMath(text: string): string {
  return text
    .replace(/\\\[/g, "$$")
    .replace(/\\\]/g, "$$")
    .replace(/\\\(/g, "$")
    .replace(/\\\)/g, "$");
}

export function RichContent({ content, className }: RichContentProps) {
  const normalized = normalizeMath(content);

  return (
    <div className={cn("prose prose-invert max-w-none", className)}>
      <ReactMarkdown
        remarkPlugins={[remarkMath, remarkGfm]}
        rehypePlugins={[rehypeKatex]}
        components={{
          /* Style code blocks */
          pre({ children }) {
            return (
              <pre className="rounded-lg bg-[hsl(var(--secondary))] p-4 overflow-x-auto text-sm">
                {children}
              </pre>
            );
          },
          code({ children, className: codeClass }) {
            const isInline = !codeClass;
            if (isInline) {
              return (
                <code className="rounded bg-[hsl(var(--secondary))] px-1.5 py-0.5 text-sm font-mono">
                  {children}
                </code>
              );
            }
            return <code className={codeClass}>{children}</code>;
          },
          /* Style tables */
          table({ children }) {
            return (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-sm">{children}</table>
              </div>
            );
          },
          th({ children }) {
            return (
              <th className="border border-[hsl(var(--border))] bg-[hsl(var(--secondary))] px-3 py-2 text-left font-medium">
                {children}
              </th>
            );
          },
          td({ children }) {
            return (
              <td className="border border-[hsl(var(--border))] px-3 py-2">{children}</td>
            );
          },
        }}
      >
        {normalized}
      </ReactMarkdown>
    </div>
  );
}

/**
 * Chat Page — General AI chatbot with streaming responses.
 * Full-screen chat interface. Multi-thread. LaTeX + Markdown rendering.
 * Context-aware: can see courses, tasks, calendar, focus stats.
 */

import { useState, useRef, useEffect, useCallback } from "react";
import { Send, Plus, Bot, User, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { RichContent } from "@/components/RichContent";
import { cn } from "@/lib/cn";
import { useStore } from "@/lib/store";
import { sendChatMessage } from "@/lib/api";
import type { ChatThreadId } from "@stellar/core";

export default function ChatPage() {
  const threads = useStore((s) => s.chatThreads);
  const messages = useStore((s) => s.chatMessages);
  const addThread = useStore((s) => s.addChatThread);
  const addMessage = useStore((s) => s.addChatMessage);

  const [activeThreadId, setActiveThreadId] = useState<ChatThreadId | null>(
    threads[0]?.id ?? null
  );
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const activeMessages = messages.filter((m) => m.threadId === activeThreadId);

  /** Scroll to bottom when messages change */
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeMessages.length, streamingContent]);

  /** Auto-focus input */
  useEffect(() => {
    inputRef.current?.focus();
  }, [activeThreadId]);

  /** Create a new chat thread */
  const handleNewThread = useCallback(() => {
    const id = addThread("New Chat");
    setActiveThreadId(id);
    setInput("");
  }, [addThread]);

  /** Send a message and stream the response */
  const handleSend = useCallback(async () => {
    if (!input.trim() || isStreaming) return;

    let threadId = activeThreadId;
    if (!threadId) {
      threadId = addThread(input.slice(0, 50));
      setActiveThreadId(threadId);
    }

    /* Add user message */
    addMessage({ threadId, role: "user", content: input.trim() });
    const userMessage = input.trim();
    setInput("");
    setIsStreaming(true);
    setStreamingContent("");

    try {
      /* Try streaming from server */
      const stream = await sendChatMessage(threadId, userMessage);

      if (stream) {
        const reader = stream.getReader();
        const decoder = new TextDecoder();
        let fullContent = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split("\n");

          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;
            const payload = line.slice(6);
            if (payload === "[DONE]") break;

            try {
              const parsed = JSON.parse(payload) as { delta?: string };
              if (parsed.delta) {
                fullContent += parsed.delta;
                setStreamingContent(fullContent);
              }
            } catch {
              /* Skip malformed SSE */
            }
          }
        }

        addMessage({ threadId: threadId!, role: "assistant", content: fullContent });
      }
    } catch {
      /* Fallback: add a placeholder response if server is unavailable */
      addMessage({
        threadId: threadId!,
        role: "assistant",
        content: "I'm currently running in offline mode. Connect to the Stellar server to enable AI responses, or configure an AI provider in Settings.",
      });
    } finally {
      setIsStreaming(false);
      setStreamingContent("");
    }
  }, [input, activeThreadId, isStreaming, addThread, addMessage]);

  /** Handle Enter to send, Shift+Enter for newline */
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex h-full">
      {/* Thread Sidebar */}
      <div className="w-64 border-r border-[hsl(var(--border))] flex flex-col bg-[hsl(var(--sidebar))]">
        <div className="p-3 border-b border-[hsl(var(--border))]">
          <Button variant="outline" size="sm" className="w-full" onClick={handleNewThread}>
            <Plus className="h-4 w-4" /> New Chat
          </Button>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {threads.length === 0 ? (
            <p className="text-xs text-[hsl(var(--muted-foreground))] p-2">No conversations yet</p>
          ) : (
            threads
              .slice()
              .sort((a, b) => b.updatedAt - a.updatedAt)
              .map((thread) => (
                <button
                  key={thread.id}
                  onClick={() => setActiveThreadId(thread.id)}
                  className={cn(
                    "w-full text-left px-3 py-2 rounded-lg text-sm truncate transition-colors",
                    thread.id === activeThreadId
                      ? "bg-[hsl(var(--primary)/0.15)] text-[hsl(var(--primary))]"
                      : "text-[hsl(var(--sidebar-foreground))] hover:bg-[hsl(var(--secondary))]"
                  )}
                >
                  {thread.title}
                </button>
              ))
          )}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {activeMessages.length === 0 && !isStreaming && (
            <div className="flex-1 flex items-center justify-center h-full">
              <div className="text-center">
                <Bot className="h-12 w-12 mx-auto mb-4 text-[hsl(var(--muted-foreground))]" />
                <h2 className="text-lg font-semibold mb-1">Start a conversation</h2>
                <p className="text-sm text-[hsl(var(--muted-foreground))] max-w-sm">
                  Ask me anything — study questions, math problems, or let me help you plan your week.
                  I support full LaTeX: $E = mc^2$
                </p>
              </div>
            </div>
          )}

          {activeMessages.map((msg) => (
            <div
              key={msg.id}
              className={cn(
                "flex gap-3 max-w-3xl",
                msg.role === "user" ? "ml-auto flex-row-reverse" : ""
              )}
            >
              <div
                className={cn(
                  "flex-shrink-0 h-8 w-8 rounded-full flex items-center justify-center",
                  msg.role === "user"
                    ? "bg-[hsl(var(--primary))]"
                    : "bg-[hsl(var(--accent))]"
                )}
              >
                {msg.role === "user" ? (
                  <User className="h-4 w-4 text-white" />
                ) : (
                  <Bot className="h-4 w-4 text-white" />
                )}
              </div>
              <div
                className={cn(
                  "rounded-2xl px-4 py-3 max-w-[80%]",
                  msg.role === "user"
                    ? "bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]"
                    : "bg-[hsl(var(--card))] border border-[hsl(var(--border))]"
                )}
              >
                {msg.role === "user" ? (
                  <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                ) : (
                  <RichContent content={msg.content} className="text-sm" />
                )}
              </div>
            </div>
          ))}

          {/* Streaming response */}
          {isStreaming && (
            <div className="flex gap-3 max-w-3xl">
              <div className="flex-shrink-0 h-8 w-8 rounded-full flex items-center justify-center bg-[hsl(var(--accent))]">
                <Bot className="h-4 w-4 text-white" />
              </div>
              <div className="rounded-2xl px-4 py-3 bg-[hsl(var(--card))] border border-[hsl(var(--border))] max-w-[80%]">
                {streamingContent ? (
                  <RichContent content={streamingContent} className="text-sm" />
                ) : (
                  <Loader2 className="h-4 w-4 animate-spin text-[hsl(var(--muted-foreground))]" />
                )}
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="border-t border-[hsl(var(--border))] p-4">
          <div className="max-w-3xl mx-auto flex gap-2">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask anything... (Shift+Enter for newline)"
              rows={1}
              className={cn(
                "flex-1 resize-none rounded-xl border border-[hsl(var(--input))]",
                "bg-transparent px-4 py-3 text-sm",
                "placeholder:text-[hsl(var(--muted-foreground))]",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))]",
                "max-h-32 overflow-y-auto"
              )}
              style={{ minHeight: "44px" }}
              onInput={(e) => {
                const target = e.target as HTMLTextAreaElement;
                target.style.height = "auto";
                target.style.height = Math.min(target.scrollHeight, 128) + "px";
              }}
            />
            <Button
              size="icon"
              onClick={handleSend}
              disabled={!input.trim() || isStreaming}
              className="self-end"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

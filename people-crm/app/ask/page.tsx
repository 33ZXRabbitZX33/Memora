"use client";

import { useState } from "react";

type Message = { role: "user" | "assistant"; content: string };

export default function AskPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  async function send() {
    const question = input.trim();
    if (!question || loading) return;

    setMessages((m) => [...m, { role: "user", content: question }]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });
      const data = await res.json();
      setMessages((m) => [
        ...m,
        { role: "assistant", content: data.answer ?? `ERROR: ${data.error}` },
      ]);
    } catch (e: any) {
      setMessages((m) => [...m, { role: "assistant", content: `ERROR: ${e.message}` }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="max-w-2xl mx-auto">
      <p className="font-mono text-[10px] text-cyan uppercase tracking-[0.3em] mb-2">
        // Query Interface
      </p>
      <h1 className="font-display font-semibold text-3xl mb-6 text-fog">Ask the Archive</h1>

      <div className="hud p-5 min-h-[320px] flex flex-col">
        <div className="flex-1 space-y-4 mb-4 overflow-y-auto max-h-[50vh]">
          {messages.length === 0 && (
            <p className="font-mono text-xs text-dim">
              // Try: "who did I meet on 2026-07-15?" or "who likes coffee?"
            </p>
          )}
          {messages.map((m, i) => (
            <div key={i}>
              <p className="font-mono text-[10px] uppercase tracking-widest text-dim mb-1">
                {m.role === "user" ? "YOU" : "ASSISTANT"}
              </p>
              <p
                className={`font-body text-sm whitespace-pre-wrap ${
                  m.role === "user" ? "text-fog" : "text-cyan"
                }`}
              >
                {m.content}
              </p>
            </div>
          ))}
          {loading && (
            <p className="font-mono text-xs text-cyan animate-pulse">// Searching archive...</p>
          )}
        </div>

        <div className="flex gap-2 pt-4 border-t border-cyan/15">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
            placeholder="Ask about anyone or anything..."
            className="input"
            style={{ flex: "1 1 0%", minWidth: 0, width: "auto" }}
          />
          <button
            onClick={send}
            disabled={loading}
            className="font-mono text-xs uppercase tracking-widest bg-cyan text-void px-4 hover:bg-fog transition-colors disabled:opacity-50"
          >
            Ask
          </button>
        </div>
      </div>
    </main>
  );
}

"use client";

import { useState, useRef, useEffect } from "react";

export default function ChatPanel({ modelId, modelName }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!input.trim()) {
      return;
    }

    const prompt = input.trim();

    setMessages((prev) => [...prev, { role: "user", content: prompt }]);
    setInput("");
    setIsSending(true);
    setError("");

    try {
      const response = await fetch(`/api/models/${modelId}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.error || "Model request failed");
      }

      const answer = Array.isArray(data.response)
        ? data.response.map((entry) => entry.text || entry.content || "").join("")
        : data.response?.text || data.response || "";

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: answer || "(No response)",
        },
      ]);
    } catch (err) {
      const message = err.message || "Could not reach the model";
      setError(message);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `(error) ${message}`,
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex-1 overflow-y-auto rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm">
        {messages.length === 0 ? (
          <p className="text-sm text-zinc-500">
            Container ready. Ask {modelName} anything.
          </p>
        ) : (
          <ul className="space-y-4 text-sm text-zinc-800">
            {messages.map((message, index) => (
              <li key={`${message.role}-${index}`} className="space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                  {message.role === "user" ? "You" : modelName}
                </p>
                <p className="whitespace-pre-wrap rounded-2xl bg-zinc-50 p-3">
                  {message.content}
                </p>
              </li>
            ))}
          </ul>
        )}
        <div ref={endRef} />
      </div>

      <form onSubmit={handleSubmit} className="space-y-2">
        <textarea
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Send a prompt to your model"
          rows={3}
          className="w-full resize-none rounded-2xl border border-zinc-300 bg-white px-4 py-3 text-sm shadow-sm focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-400"
          disabled={isSending}
        />
        {error && (
          <p className="text-xs text-red-600" role="alert">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={isSending}
          className="rounded-full bg-zinc-900 px-6 py-2 text-sm font-semibold text-white transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSending ? "Thinking..." : "Send"}
        </button>
      </form>
    </div>
  );
}

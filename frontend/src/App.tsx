import { useState, useRef, useEffect } from "react";
import { askQuestion, ingestAll } from "./api";
import { SourceCard } from "./components/SourceCard";
import type { Message } from "./types";

export default function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [ingesting, setIngesting] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleAsk = async () => {
    if (!input.trim() || loading) return;

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: input,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    try {
      const result = await askQuestion(userMessage.content);
      const assistantMessage: Message = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: result.answer,
        sources: result.sources,
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: "Error reaching the backend. Is it running?",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleIngest = async () => {
    setIngesting(true);
    try {
      const result = await ingestAll();
      alert(`Ingested ${result.files} files → ${result.chunks} chunks`);
    } catch {
      alert("Ingestion failed. Check backend logs.");
    } finally {
      setIngesting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col items-center py-8 px-4">
      <div className="w-full max-w-2xl flex flex-col gap-4">
        {/* Header */}
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-800">
            Personal Knowledge Agent
          </h1>
          <button
            onClick={handleIngest}
            disabled={ingesting}
            className="text-sm bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50"
          >
            {ingesting ? "Ingesting..." : "⚡ Ingest Notes"}
          </button>
        </div>

        {/* Messages */}
        <div className="bg-white rounded-xl shadow p-4 flex flex-col gap-4 min-h-96 max-h-[60vh] overflow-y-auto">
          {messages.length === 0 && (
            <p className="text-gray-400 text-sm text-center mt-8">
              Ingest your notes, then ask anything.
            </p>
          )}
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col gap-2 ${msg.role === "user" ? "items-end" : "items-start"}`}
            >
              <div
                className={`rounded-xl px-4 py-2 max-w-prose text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === "user"
                    ? "bg-blue-600 text-white"
                    : "bg-gray-100 text-gray-800"
                }`}
              >
                {msg.content}
              </div>
              {msg.sources && msg.sources.length > 0 && (
                <div className="w-full flex flex-col gap-2 mt-1">
                  <p className="text-xs text-gray-400 font-medium">
                    Sources used:
                  </p>
                  {msg.sources.map((source, i) => (
                    <SourceCard key={i} source={source} />
                  ))}
                </div>
              )}
            </div>
          ))}
          {loading && (
            <div className="text-sm text-gray-400 animate-pulse">
              Thinking...
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAsk()}
            placeholder="Ask something about your notes..."
            className="flex-1 border border-gray-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={handleAsk}
            disabled={loading || !input.trim()}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 text-sm"
          >
            Ask
          </button>
        </div>
      </div>
    </div>
  );
}

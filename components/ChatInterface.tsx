"use client";

import { useState, useRef, useEffect } from "react";
import { Send, Bot, User, Loader2, X } from "lucide-react";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

interface ChatInterfaceProps {
  messages: ChatMessage[];
  onSubmit: (message: string) => void;
  isLoading: boolean;
  sendAllRows: boolean;
  setSendAllRows: (val: boolean) => void;
  onClose?: () => void;
}

export function ChatInterface({ messages, onSubmit, isLoading, sendAllRows, setSendAllRows, onClose }: ChatInterfaceProps) {
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    onSubmit(input);
    setInput("");
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e as any);
    }
  };

  return (
    <div className="flex flex-col h-full bg-gray-900 border-gray-800 text-white w-full shrink-0">
      <div className="p-4 border-b border-gray-800 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <Bot className="text-emerald-500" size={20} />
          <h2 className="font-semibold">AI Assistant</h2>
        </div>
        {onClose && (
          <button 
            onClick={onClose} 
            className="text-gray-400 hover:text-gray-200 transition-colors p-1 rounded hover:bg-gray-800"
            title="Collapse Sidebar"
          >
            <X size={16} />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="text-gray-500 text-sm text-center mt-10">
            Ask me to add rows, clear the sheet, or edit cells!
          </div>
        )}
        
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${
              msg.role === "user" ? "items-end" : "items-start"
            }`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-2 ${
                msg.role === "user"
                  ? "bg-emerald-600 text-white rounded-br-none"
                  : "bg-gray-800 text-gray-200 rounded-bl-none border border-gray-700"
              }`}
            >
              <span className="text-sm break-words whitespace-pre-wrap">
                {msg.content}
              </span>
            </div>
            <span className="text-[10px] text-gray-500 mt-1 mx-1">
              {msg.role === "user" ? "You" : "Gemini"}
            </span>
          </div>
        ))}

        {isLoading && (
          <div className="flex items-center gap-2 text-gray-400 text-sm py-2">
            <Loader2 className="animate-spin" size={14} />
            Working on spreadsheet...
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSubmit} className="p-4 border-t border-gray-800 focus-within:bg-gray-800/50 transition-colors">
        <div className="flex items-center mb-2 px-1">
          <label className="flex items-center gap-2 text-xs text-gray-400 cursor-pointer hover:text-gray-300 transition-colors">
            <input 
              type="checkbox" 
              checked={sendAllRows} 
              onChange={(e) => setSendAllRows(e.target.checked)}
              className="rounded bg-gray-800 border-gray-700 text-emerald-500 focus:ring-emerald-500 focus:ring-offset-gray-900"
            />
            Send all rows to AI Context
          </label>
        </div>
        <div className="relative flex items-end">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a command..."
            disabled={isLoading}
            rows={Math.min(input.split("\n").length, 5)}
            className="w-full bg-gray-900 border border-gray-700 rounded-2xl py-3 pl-4 pr-12 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 disabled:opacity-50 transition-all resize-none min-h-[44px] max-h-32 overflow-y-auto custom-scrollbar"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="absolute right-2 bottom-1.5 p-2 rounded-full bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-50 disabled:hover:bg-emerald-600 transition-colors flex items-center justify-center shadow-lg shadow-emerald-500/20"
          >
            <Send size={14} className="ml-0.5" />
          </button>
        </div>
      </form>
    </div>
  );
}

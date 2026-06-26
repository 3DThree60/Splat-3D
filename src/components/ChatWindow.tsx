'use client';

import { useState, useRef, useEffect } from 'react';
import MessageBubble, { Message, Citation } from './MessageBubble';

const MATERIALS_TRIGGERS = [
  'what do i need',
  'materials',
  'tools',
  'checklist',
  'shopping list',
  'supply',
  'equipment',
];

function isMaterialsRequest(text: string): boolean {
  const lower = text.toLowerCase();
  return MATERIALS_TRIGGERS.some((t) => lower.includes(t));
}

export default function ChatWindow() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content:
        "Kia ora! I'm CodeMate NZ, your NZ Building Code compliance assistant. Ask me anything about the Building Code — I'll give you cited answers straight from MBIE documents. You can also ask for a materials or tools checklist after any compliance question.",
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Build history for multi-turn (exclude system greeting and streaming placeholders)
  function buildHistory() {
    return messages
      .filter((m) => !m.isStreaming)
      .map((m) => ({
        role: m.role,
        content: m.content,
      }));
  }

  async function sendMessage() {
    const text = input.trim();
    if (!text || loading) return;

    setInput('');
    setLoading(true);

    const userMessage: Message = { role: 'user', content: text };
    const placeholderId = Date.now();

    setMessages((prev) => [
      ...prev,
      userMessage,
      {
        role: 'assistant',
        content: '',
        isStreaming: true,
        isMaterials: isMaterialsRequest(text),
      },
    ]);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, history: buildHistory() }),
      });

      if (!res.ok) throw new Error('API error');

      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let citations: Citation[] = [];
      let accumulated = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const payload = line.slice(6);
          if (payload === '[DONE]') break;
          try {
            const event = JSON.parse(payload);
            if (event.type === 'citations') {
              citations = event.citations;
              setMessages((prev) => {
                const next = [...prev];
                const last = next[next.length - 1];
                next[next.length - 1] = { ...last, citations };
                return next;
              });
            } else if (event.type === 'text') {
              accumulated += event.text;
              setMessages((prev) => {
                const next = [...prev];
                const last = next[next.length - 1];
                next[next.length - 1] = { ...last, content: accumulated };
                return next;
              });
            }
          } catch {
            // ignore parse errors
          }
        }
      }

      // Finalize — remove streaming flag
      setMessages((prev) => {
        const next = [...prev];
        const last = next[next.length - 1];
        next[next.length - 1] = { ...last, isStreaming: false };
        return next;
      });
    } catch (err) {
      setMessages((prev) => {
        const next = [...prev];
        next[next.length - 1] = {
          role: 'assistant',
          content: 'Sorry, something went wrong. Please try again.',
          isStreaming: false,
        };
        return next;
      });
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  const suggestions = [
    'What are the fire escape requirements for a 3-storey residential building?',
    'What insulation R-values are required for H1 compliance in Climate Zone 2?',
    'What are the minimum stair tread and riser dimensions under NZ Building Code?',
  ];

  return (
    <div className="flex flex-col h-full">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {messages.map((msg, i) => (
          <MessageBubble key={i} message={msg} />
        ))}
        {messages.length === 1 && (
          <div className="space-y-2 pt-4">
            <p className="text-xs text-gray-500 text-center mb-3">Try asking:</p>
            {suggestions.map((s, i) => (
              <button
                key={i}
                onClick={() => setInput(s)}
                className="block w-full text-left text-sm text-gray-300 bg-gray-800/50 hover:bg-gray-700/60 border border-gray-700 hover:border-[#E8C930]/40 px-4 py-3 rounded-xl transition-colors"
              >
                {s}
              </button>
            ))}
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input area */}
      <div className="border-t border-gray-700 p-4 bg-gray-900/80 backdrop-blur-sm">
        <div className="flex gap-3 items-end max-w-4xl mx-auto">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about the NZ Building Code… (Enter to send, Shift+Enter for new line)"
            rows={1}
            className="flex-1 bg-gray-800 border border-gray-600 focus:border-[#E8C930]/60 focus:ring-1 focus:ring-[#E8C930]/30 rounded-xl px-4 py-3 text-sm text-gray-100 placeholder-gray-500 outline-none resize-none transition-colors"
            style={{ minHeight: '48px', maxHeight: '160px' }}
            onInput={(e) => {
              const el = e.currentTarget;
              el.style.height = 'auto';
              el.style.height = Math.min(el.scrollHeight, 160) + 'px';
            }}
          />
          <button
            onClick={sendMessage}
            disabled={loading || !input.trim()}
            className="shrink-0 bg-[#E8C930] hover:bg-[#d4b52a] disabled:opacity-40 disabled:cursor-not-allowed text-gray-900 font-semibold px-5 py-3 rounded-xl text-sm transition-colors"
          >
            {loading ? (
              <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            )}
          </button>
        </div>
        <p className="text-xs text-gray-600 text-center mt-2 max-w-4xl mx-auto">
          CodeMate NZ provides general guidance only. Final compliance responsibility rests with the licensed professional.
        </p>
      </div>
    </div>
  );
}

'use client';

import CitationBadge from './CitationBadge';
import MaterialsList from './MaterialsList';

export interface Citation {
  document_name: string;
  clause_ref: string;
  revision_date: string;
  similarity?: number;
}

export interface Message {
  role: 'user' | 'assistant';
  content: string;
  citations?: Citation[];
  isMaterials?: boolean;
  isStreaming?: boolean;
}

export default function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === 'user';

  return (
    <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
      {/* Avatar */}
      <div
        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold ${
          isUser ? 'bg-[#E8C930] text-gray-900' : 'bg-gray-700 text-[#E8C930]'
        }`}
      >
        {isUser ? 'You' : 'CM'}
      </div>

      <div className={`max-w-[80%] space-y-2 ${isUser ? 'items-end' : 'items-start'} flex flex-col`}>
        {/* Bubble */}
        <div
          className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
            isUser
              ? 'bg-[#E8C930] text-gray-900 rounded-tr-sm'
              : 'bg-gray-800 text-gray-100 rounded-tl-sm border border-gray-700'
          }`}
        >
          {message.isMaterials && !isUser ? (
            <MaterialsList content={message.content} />
          ) : (
            <span className="whitespace-pre-wrap">{message.content}</span>
          )}
          {message.isStreaming && (
            <span className="inline-block w-1.5 h-4 ml-0.5 bg-[#E8C930] animate-pulse rounded-sm align-middle" />
          )}
        </div>

        {/* Citations */}
        {message.citations && message.citations.length > 0 && (
          <div className="flex flex-wrap gap-1.5 px-1">
            {message.citations.map((c, i) => (
              <CitationBadge key={i} citation={c} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

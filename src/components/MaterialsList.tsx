'use client';

interface MaterialsListProps {
  content: string;
}

// Renders structured materials/tools output with highlighted sections
export default function MaterialsList({ content }: MaterialsListProps) {
  const lines = content.split('\n');

  return (
    <div className="space-y-1">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-2" />;

        // Section headers (lines ending with : or starting with ##)
        if (trimmed.startsWith('##') || trimmed.endsWith(':')) {
          return (
            <div key={i} className="text-[#E8C930] font-semibold text-sm mt-3 mb-1">
              {trimmed.replace(/^#+\s*/, '')}
            </div>
          );
        }

        // Bullet items
        if (trimmed.startsWith('-') || trimmed.startsWith('•') || trimmed.startsWith('*')) {
          return (
            <div key={i} className="flex gap-2 text-sm text-gray-200 pl-2">
              <span className="text-[#E8C930] shrink-0">▸</span>
              <span>{trimmed.replace(/^[-•*]\s*/, '')}</span>
            </div>
          );
        }

        return (
          <p key={i} className="text-sm text-gray-200">
            {trimmed}
          </p>
        );
      })}
    </div>
  );
}

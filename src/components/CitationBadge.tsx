'use client';

interface Citation {
  document_name: string;
  clause_ref: string;
  revision_date: string;
  similarity?: number;
}

export default function CitationBadge({ citation }: { citation: Citation }) {
  return (
    <span className="inline-flex items-center gap-1.5 bg-[#E8C930]/10 border border-[#E8C930]/30 text-[#E8C930] text-xs font-medium px-2.5 py-1 rounded-full">
      <svg className="w-3 h-3 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
      <span>{citation.document_name}</span>
      {citation.clause_ref && (
        <>
          <span className="opacity-50">·</span>
          <span>Clause {citation.clause_ref}</span>
        </>
      )}
      {citation.revision_date && (
        <>
          <span className="opacity-50">·</span>
          <span>{citation.revision_date}</span>
        </>
      )}
    </span>
  );
}

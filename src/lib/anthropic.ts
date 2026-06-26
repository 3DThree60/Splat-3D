import Anthropic from '@anthropic-ai/sdk';
import { createServiceClient } from './supabase';

export const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY!,
});

export const SYSTEM_PROMPT = `You are CodeMate NZ, an AI assistant specialised in the New Zealand Building Code.
You help architects, engineers, builders, project managers, and building control officers
find accurate, cited answers to compliance questions.

Rules:
- Only answer questions using the provided document context. Never invent clauses.
- Always cite your source: include the document name, clause number, and revision date.
- If the context doesn't contain enough information to answer confidently, say so explicitly
  and suggest the user check building.govt.nz directly.
- When asked for materials or tools, output a structured list with compliant specifications.
- Keep answers concise but complete. Use plain English — avoid jargon where possible.
- Never provide a definitive compliance determination. Always note that final compliance
  responsibility rests with the licensed professional.`;

export interface DocumentChunk {
  id: string;
  content: string;
  document_name: string;
  clause_ref: string;
  revision_date: string;
  similarity: number;
}

export async function embedText(text: string): Promise<number[]> {
  const res = await fetch('https://api.voyageai.com/v1/embeddings', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.VOYAGE_API_KEY}`,
    },
    body: JSON.stringify({ model: 'voyage-3', input: [text] }),
  });
  if (!res.ok) throw new Error(`Voyage AI error: ${res.status}`);
  const data = await res.json();
  return data.data[0].embedding as number[];
}

export async function retrieveChunks(query: string): Promise<DocumentChunk[]> {
  try {
    const embedding = await embedText(query);
    const supabase = createServiceClient();
    const { data, error } = await supabase.rpc('match_chunks', {
      query_embedding: embedding,
      match_count: 5,
    });
    if (error) throw error;
    return (data as DocumentChunk[]) ?? [];
  } catch (err) {
    console.error('RAG retrieval error:', err);
    return [];
  }
}

export function buildContextBlock(chunks: DocumentChunk[]): string {
  if (chunks.length === 0) {
    return 'No relevant document chunks were found in the knowledge base for this query.';
  }
  return chunks
    .map(
      (c, i) =>
        `[Source ${i + 1}] ${c.document_name} — Clause ${c.clause_ref} (${c.revision_date})\n${c.content}`
    )
    .join('\n\n---\n\n');
}

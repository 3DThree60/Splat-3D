export interface Chunk {
  content: string;
  pageNumber: number;
  tokenEstimate: number;
}

// Rough token estimate: 1 token ≈ 4 chars
function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

export function chunkText(
  text: string,
  pageNumber: number,
  targetTokens = 500,
  overlapTokens = 50
): Chunk[] {
  const targetChars = targetTokens * 4;
  const overlapChars = overlapTokens * 4;
  const chunks: Chunk[] = [];

  let start = 0;
  while (start < text.length) {
    const end = start + targetChars;
    const slice = text.slice(start, end);
    chunks.push({
      content: slice.trim(),
      pageNumber,
      tokenEstimate: estimateTokens(slice),
    });
    if (end >= text.length) break;
    start = end - overlapChars;
  }

  return chunks.filter((c) => c.content.length > 50);
}

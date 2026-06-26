#!/usr/bin/env ts-node
/**
 * CodeMate NZ — document ingestion CLI
 *
 * Usage:
 *   npx ts-node scripts/ingest.ts ./path/to/pdfs
 *
 * Requires environment variables:
 *   ANTHROPIC_API_KEY
 *   NEXT_PUBLIC_SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 */

import * as fs from 'fs';
import * as path from 'path';
import { createClient } from '@supabase/supabase-js';
import { chunkText } from '../src/lib/chunker';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

async function embedText(text: string): Promise<number[]> {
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

// Simple text extraction — for real PDFs use pdf-parse or pdfjs-dist
function extractTextFromFile(filePath: string): { text: string; pageCount: number } {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.txt') {
    return { text: fs.readFileSync(filePath, 'utf-8'), pageCount: 1 };
  }
  // PDF: attempt to use pdf-parse if available, otherwise throw
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const pdfParse = require('pdf-parse');
    const buffer = fs.readFileSync(filePath);
    // pdf-parse is synchronous via callback but we'll handle async in caller
    throw new Error('Use the async extractPdf helper');
  } catch {
    throw new Error(`Cannot parse ${ext} files without pdf-parse. Run: npm install pdf-parse`);
  }
}

async function extractPdf(filePath: string): Promise<Array<{ text: string; pageNumber: number }>> {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const pdfParse = require('pdf-parse');
  const buffer = fs.readFileSync(filePath);
  const data = await pdfParse(buffer);
  // Split by form feed (page breaks) as a heuristic
  const pages = data.text.split('\f');
  return pages.map((text: string, i: number) => ({ text, pageNumber: i + 1 }));
}

// Extract clause ref from text heuristic (e.g. "B1/AS1" or "Clause 2.1")
function extractClauseRef(text: string): string | null {
  const match =
    text.match(/\b([A-Z]\d\/[A-Z]+\d+)\b/) ??
    text.match(/(?:clause|section)\s+([\d.]+)/i);
  return match ? match[1] : null;
}

// Extract revision date from filename or text
function extractRevisionDate(filename: string, text: string): string | null {
  const match =
    filename.match(/(\d{4}-\d{2}-\d{2})/) ??
    text.match(/(?:revision|revised|updated|dated)[:\s]+(\w+ \d{4})/i) ??
    text.match(/(\d{1,2}[\/\-]\d{4})/);
  return match ? match[1] : null;
}

async function ingestFile(filePath: string) {
  const filename = path.basename(filePath);
  const documentName = filename.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' ');
  console.log(`\nIngesting: ${filename}`);

  const ext = path.extname(filePath).toLowerCase();
  let pages: Array<{ text: string; pageNumber: number }>;

  if (ext === '.pdf') {
    pages = await extractPdf(filePath);
  } else if (ext === '.txt') {
    const text = fs.readFileSync(filePath, 'utf-8');
    pages = [{ text, pageNumber: 1 }];
  } else {
    console.warn(`  Skipping unsupported file type: ${ext}`);
    return;
  }

  let totalChunks = 0;

  for (const page of pages) {
    if (!page.text.trim()) continue;
    const chunks = chunkText(page.text, page.pageNumber);

    for (const chunk of chunks) {
      const clauseRef = extractClauseRef(chunk.content);
      const revisionDate = extractRevisionDate(filename, chunk.content);
      const embedding = await embedText(chunk.content);

      const { error } = await supabase.from('document_chunks').insert({
        content: chunk.content,
        embedding,
        document_name: documentName,
        clause_ref: clauseRef,
        revision_date: revisionDate,
        page_number: chunk.pageNumber,
      });

      if (error) {
        console.error(`  Error inserting chunk: ${error.message}`);
      } else {
        totalChunks++;
        process.stdout.write(`  Inserted chunk ${totalChunks} (page ${chunk.pageNumber})\r`);
      }
    }
  }

  console.log(`  Done — ${totalChunks} chunks ingested from ${pages.length} pages`);
}

async function main() {
  const inputPath = process.argv[2];
  if (!inputPath) {
    console.error('Usage: npx ts-node scripts/ingest.ts <path-to-folder-or-file>');
    process.exit(1);
  }

  const stat = fs.statSync(inputPath);
  const files = stat.isDirectory()
    ? fs.readdirSync(inputPath).map((f) => path.join(inputPath, f))
    : [inputPath];

  const supported = files.filter((f) => ['.pdf', '.txt'].includes(path.extname(f).toLowerCase()));
  console.log(`Found ${supported.length} supported file(s) to ingest`);

  for (const file of supported) {
    await ingestFile(file);
  }

  console.log('\nIngestion complete.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

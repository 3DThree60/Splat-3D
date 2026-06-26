import { NextRequest, NextResponse } from 'next/server';
import { embedText } from '@/lib/anthropic';
import { createServiceClient } from '@/lib/supabase';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { content, document_name, clause_ref, revision_date, page_number } = await req.json();

  if (!content || !document_name) {
    return NextResponse.json({ error: 'content and document_name required' }, { status: 400 });
  }

  const embedding = await embedText(content);
  const supabase = createServiceClient();

  const { error } = await supabase.from('document_chunks').upsert({
    content,
    embedding,
    document_name,
    clause_ref: clause_ref ?? null,
    revision_date: revision_date ?? null,
    page_number: page_number ?? null,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}

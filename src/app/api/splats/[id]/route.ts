import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { unlink } from 'fs/promises';
import path from 'path';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getDb();
  const splat = db.prepare('SELECT * FROM splats WHERE id = ?').get(id);
  if (!splat) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  return NextResponse.json(splat);
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getDb();
  const splat = db.prepare('SELECT * FROM splats WHERE id = ?').get(id) as { file_path: string } | undefined;
  if (!splat) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  try {
    const filePath = path.join(process.cwd(), 'public', splat.file_path);
    await unlink(filePath);
  } catch {
    // ignore missing file
  }

  db.prepare('DELETE FROM splats WHERE id = ?').run(id);
  return NextResponse.json({ success: true });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();
  const db = getDb();
  db.prepare(`
    UPDATE splats SET name = ?, description = ?, updated_at = datetime('now') WHERE id = ?
  `).run(body.name, body.description ?? null, id);
  const splat = db.prepare('SELECT * FROM splats WHERE id = ?').get(id);
  return NextResponse.json(splat);
}

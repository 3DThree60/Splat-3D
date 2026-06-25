import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET() {
  try {
    const db = getDb();
    const splats = db.prepare('SELECT * FROM splats ORDER BY created_at DESC').all();
    return NextResponse.json(splats);
  } catch (error) {
    console.error('List error:', error);
    return NextResponse.json({ error: 'Failed to list splats' }, { status: 500 });
  }
}

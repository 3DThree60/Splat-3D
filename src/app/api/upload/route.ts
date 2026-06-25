import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '@/lib/db';

const ALLOWED_FORMATS = ['.splat', '.ply', '.ksplat'];
const UPLOADS_DIR = path.join(process.cwd(), 'public', 'uploads');

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const name = formData.get('name') as string || '';
    const description = formData.get('description') as string || '';

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const ext = path.extname(file.name).toLowerCase();
    if (!ALLOWED_FORMATS.includes(ext)) {
      return NextResponse.json(
        { error: `Unsupported format. Allowed: ${ALLOWED_FORMATS.join(', ')}` },
        { status: 400 }
      );
    }

    const id = uuidv4();
    const filename = `${id}${ext}`;
    const filePath = path.join(UPLOADS_DIR, filename);

    await mkdir(UPLOADS_DIR, { recursive: true });

    const bytes = await file.arrayBuffer();
    await writeFile(filePath, Buffer.from(bytes));

    const db = getDb();
    db.prepare(`
      INSERT INTO splats (id, name, description, filename, file_path, file_size, format, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'ready')
    `).run(
      id,
      name || file.name,
      description || null,
      file.name,
      `/uploads/${filename}`,
      file.size,
      ext.slice(1)
    );

    const splat = db.prepare('SELECT * FROM splats WHERE id = ?').get(id);
    return NextResponse.json(splat, { status: 201 });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
  }
}

import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getDb, Splat } from '@/lib/db';
import SplatViewer from '@/components/SplatViewer';
import DeleteButton from '@/components/DeleteButton';

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

export const dynamic = 'force-dynamic';

export default async function SplatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = getDb();
  const splat = db.prepare('SELECT * FROM splats WHERE id = ?').get(id) as Splat | undefined;

  if (!splat) notFound();

  return (
    <div>
      <div className="mb-6 flex items-center gap-2 text-sm text-gray-400">
        <Link href="/" className="hover:text-white transition-colors">Gallery</Link>
        <span>/</span>
        <span className="text-gray-200">{splat.name}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <div className="h-[500px] lg:h-[600px]">
            <SplatViewer filePath={splat.file_path} format={splat.format} />
          </div>
          <p className="text-gray-500 text-xs mt-2 text-center">
            Drag to orbit · Scroll to zoom · Right-drag to pan
          </p>
        </div>

        <div className="space-y-6">
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 space-y-4">
            <h1 className="text-2xl font-bold text-white">{splat.name}</h1>
            {splat.description && (
              <p className="text-gray-400">{splat.description}</p>
            )}
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Format</span>
                <span className="text-gray-200 font-mono uppercase">.{splat.format}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">File size</span>
                <span className="text-gray-200">{formatBytes(splat.file_size)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Status</span>
                <span className={`font-medium ${splat.status === 'ready' ? 'text-green-400' : 'text-yellow-400'}`}>
                  {splat.status}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Uploaded</span>
                <span className="text-gray-200">{formatDate(splat.created_at)}</span>
              </div>
            </div>
          </div>

          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 space-y-3">
            <h2 className="font-semibold text-white">Actions</h2>
            <a
              href={splat.file_path}
              download={splat.filename}
              className="flex items-center gap-2 w-full bg-gray-800 hover:bg-gray-700 text-gray-200 px-4 py-2 rounded-lg text-sm transition-colors"
            >
              ↓ Download original
            </a>
            <DeleteButton id={splat.id} />
          </div>
        </div>
      </div>
    </div>
  );
}

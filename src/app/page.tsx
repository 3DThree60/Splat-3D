import Link from 'next/link';
import { getDb, Splat } from '@/lib/db';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
  });
}

export const dynamic = 'force-dynamic';

export default function GalleryPage() {
  const db = getDb();
  const splats = db.prepare('SELECT * FROM splats ORDER BY created_at DESC').all() as Splat[];

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white">Splat Gallery</h1>
          <p className="text-gray-400 mt-1">{splats.length} {splats.length === 1 ? 'scene' : 'scenes'} uploaded</p>
        </div>
        <Link
          href="/upload"
          className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-3 rounded-lg font-medium transition-colors"
        >
          + Upload Splat
        </Link>
      </div>

      {splats.length === 0 ? (
        <div className="text-center py-24 border-2 border-dashed border-gray-700 rounded-2xl">
          <div className="text-6xl mb-4">✦</div>
          <h2 className="text-xl font-semibold text-gray-300 mb-2">No splats yet</h2>
          <p className="text-gray-500 mb-6">Upload your first Gaussian splat to get started</p>
          <Link
            href="/upload"
            className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-3 rounded-lg font-medium transition-colors inline-block"
          >
            Upload Splat
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {splats.map((splat) => (
            <Link
              key={splat.id}
              href={`/splat/${splat.id}`}
              className="group bg-gray-900 border border-gray-800 rounded-xl overflow-hidden hover:border-blue-500/50 hover:shadow-lg hover:shadow-blue-500/10 transition-all"
            >
              <div className="aspect-video bg-gray-800 flex items-center justify-center relative overflow-hidden">
                <div className="text-6xl opacity-20 group-hover:opacity-30 transition-opacity">✦</div>
                <div className="absolute bottom-2 right-2 bg-gray-900/80 text-xs text-gray-400 px-2 py-1 rounded font-mono uppercase tracking-wider">
                  .{splat.format}
                </div>
              </div>
              <div className="p-4">
                <h3 className="font-semibold text-white truncate">{splat.name}</h3>
                {splat.description && (
                  <p className="text-gray-400 text-sm mt-1 truncate">{splat.description}</p>
                )}
                <div className="flex items-center justify-between mt-3 text-xs text-gray-500">
                  <span>{formatBytes(splat.file_size)}</span>
                  <span>{formatDate(splat.created_at)}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

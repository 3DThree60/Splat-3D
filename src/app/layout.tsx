import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Splat3D — Gaussian Splat Platform',
  description: 'Host, view, upload and process Gaussian splat files',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-950 text-gray-100">
        <header className="border-b border-gray-800 bg-gray-900">
          <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
            <a href="/" className="flex items-center gap-2 text-xl font-bold text-white hover:text-blue-400 transition-colors">
              <span className="text-2xl">✦</span>
              Splat3D
            </a>
            <nav className="flex items-center gap-6">
              <a href="/" className="text-gray-400 hover:text-white transition-colors text-sm">Gallery</a>
              <a href="/upload" className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
                Upload
              </a>
            </nav>
          </div>
        </header>
        <main className="max-w-7xl mx-auto px-4 py-8">
          {children}
        </main>
      </body>
    </html>
  );
}

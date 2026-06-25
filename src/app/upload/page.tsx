import UploadZone from '@/components/UploadZone';

export default function UploadPage() {
  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white">Upload Gaussian Splat</h1>
        <p className="text-gray-400 mt-1">Upload your .splat, .ply, or .ksplat files to view and share them</p>
      </div>
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8">
        <UploadZone />
      </div>
    </div>
  );
}

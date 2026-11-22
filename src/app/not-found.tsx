import Link from "next/link";
export default function NotFound() {
  return (
    <div className="min-h-screen bg-navy-800 flex items-center justify-center text-center p-4">
      <div>
        <h1 className="text-6xl font-bold text-gold-400 mb-4">404</h1>
        <p className="text-white text-lg mb-6">Page not found</p>
        <Link href="/dashboard" className="bg-gold-500 text-navy-900 px-6 py-2 rounded-lg font-medium hover:bg-gold-400 transition-colors">
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}

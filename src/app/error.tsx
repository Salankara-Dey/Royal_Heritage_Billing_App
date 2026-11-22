"use client";
import { useEffect } from "react";
export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="text-center">
        <h2 className="text-2xl font-semibold text-navy-700 mb-2">Something went wrong</h2>
        <p className="text-muted-foreground mb-4">{error.message}</p>
        <button onClick={reset} className="bg-navy-700 text-white px-6 py-2 rounded-lg hover:bg-navy-800 transition-colors">Try again</button>
      </div>
    </div>
  );
}

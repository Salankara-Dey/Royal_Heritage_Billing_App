"use client";

import { useEffect } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[DashboardError]", error);
  }, [error]);

  return (
    <div className="bg-white border border-rose-200 rounded-xl p-8 max-w-lg mx-auto my-12 text-center shadow-sm">
      <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-3">
        <AlertTriangle size={22} />
      </div>
      <h2 className="font-serif text-xl font-bold text-slate-900">
        Unable to load this view
      </h2>
      <p className="text-xs text-slate-500 mt-1.5 mb-5">
        {error.message || "An unexpected error occurred while loading operational data."}
      </p>
      <button type="button" onClick={reset} className="btn-primary text-xs">
        <RefreshCw size={13} /> Try Again
      </button>
    </div>
  );
}

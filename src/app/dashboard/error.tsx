"use client";

import { useEffect } from "react";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="bg-white rounded-2xl shadow p-6 space-y-3">
      <h2 className="text-lg font-bold">Something went wrong</h2>
      <p className="text-sm text-gray-600">
        Try again. If it keeps happening, check the terminal or the Vercel logs.
      </p>
      <button onClick={reset} className="bg-black text-white rounded-lg px-4 py-2">
        Try again
      </button>
    </div>
  );
}
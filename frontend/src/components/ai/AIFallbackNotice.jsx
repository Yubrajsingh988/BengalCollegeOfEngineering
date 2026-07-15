import React from 'react';
import { Info } from 'lucide-react';

export default function AIFallbackNotice({ fallback }) {
  if (!fallback) return null;
  return (
    <div className="flex items-center gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-600 text-xs sm:text-sm font-medium mt-3">
      <Info className="w-4 h-4 text-slate-500" />
      AI unavailable, showing safe fallback.
    </div>
  );
}

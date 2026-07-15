import React from 'react';
import { RefreshCcw, AlertCircle, Bot } from 'lucide-react';
import AIBadge from './AIBadge';
import AIFallbackNotice from './AIFallbackNotice';

export default function AIResponsePanel({ 
  isLoading, 
  error, 
  data, 
  onRetry,
  children,
  title = "AI Insights"
}) {
  if (isLoading) {
    return (
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm animate-pulse flex flex-col items-center justify-center min-h-[240px]">
        <Bot className="w-8 h-8 text-indigo-300 animate-bounce mb-3" />
        <p className="text-sm font-bold text-slate-500">AI is analyzing...</p>
      </div>
    );
  }

  if (error) {
    const isRateLimited = error?.status === 429;
    return (
      <div className="bg-red-50 p-6 rounded-2xl border border-red-100 flex flex-col items-center justify-center text-center">
        <AlertCircle className="w-8 h-8 text-red-400 mb-3" />
        <p className="text-sm font-bold text-red-800 mb-4">
          {isRateLimited 
            ? "AI requests thodi fast ho rahi hain, 1 minute baad try karein." 
            : error?.message || "Failed to get AI response."}
        </p>
        {onRetry && (
          <button 
            onClick={onRetry}
            className="flex items-center gap-2 px-4 py-2 bg-white text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition-colors text-sm font-bold shadow-sm"
          >
            <RefreshCcw className="w-4 h-4" /> Retry
          </button>
        )}
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="bg-white p-6 rounded-2xl border border-indigo-100 shadow-sm relative overflow-hidden">
      <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50 rounded-full blur-3xl -mr-10 -mt-10 opacity-60"></div>
      
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5 relative z-10">
        <div className="flex items-center gap-2">
          <Bot className="w-5 h-5 text-indigo-600" />
          <h2 className="text-lg font-black text-slate-900">{title}</h2>
        </div>
        <div className="flex items-center gap-3">
          {data.confidence && <AIBadge confidence={data.confidence} />}
          {onRetry && (
            <button onClick={onRetry} className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors" title="Regenerate">
              <RefreshCcw className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="mt-4 relative z-10">
        {children}
      </div>
      
      <AIFallbackNotice fallback={data.source === 'fallback'} />
      
      <div className="mt-6 pt-4 border-t border-slate-100 relative z-10 flex items-center justify-between">
         <p className="text-xs sm:text-xs font-bold text-slate-500 uppercase tracking-wider">
           Generated from your profile & platform data
         </p>
      </div>
    </div>
  );
}

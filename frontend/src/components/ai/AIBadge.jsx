import React from 'react';
import { Sparkles, CheckCircle, AlertTriangle } from 'lucide-react';

export default function AIBadge({ confidence = 'medium' }) {
  const isHigh = confidence === 'high';
  const isLow = confidence === 'low';
  
  const colorClass = isHigh ? 'text-emerald-700 bg-emerald-50 border-emerald-200' : 
                     isLow ? 'text-amber-700 bg-amber-50 border-amber-200' : 
                     'text-indigo-700 bg-indigo-50 border-indigo-200';
                     
  const Icon = isHigh ? CheckCircle : isLow ? AlertTriangle : Sparkles;

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${colorClass}`}>
      <Icon className="w-3.5 h-3.5" />
      AI Confidence: {confidence.charAt(0).toUpperCase() + confidence.slice(1)}
    </span>
  );
}

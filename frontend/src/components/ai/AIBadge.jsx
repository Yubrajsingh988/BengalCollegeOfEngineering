import React from 'react';
import { Sparkles, CheckCircle, AlertTriangle } from 'lucide-react';

export default function AIBadge({ confidence = 'medium' }) {
  const numericConfidence = Number(confidence);
  const hasNumericConfidence = Number.isFinite(numericConfidence);
  const normalizedConfidence = hasNumericConfidence
    ? numericConfidence >= 75
      ? 'high'
      : numericConfidence < 45
        ? 'low'
        : 'medium'
    : String(confidence || 'medium').toLowerCase();

  const isHigh = normalizedConfidence === 'high';
  const isLow = normalizedConfidence === 'low';
  const label = hasNumericConfidence
    ? `${Math.max(0, Math.min(100, Math.round(numericConfidence)))}%`
    : normalizedConfidence.charAt(0).toUpperCase() + normalizedConfidence.slice(1);
  
  const colorClass = isHigh ? 'text-emerald-700 bg-emerald-50 border-emerald-200' : 
                     isLow ? 'text-amber-700 bg-amber-50 border-amber-200' : 
                     'text-indigo-700 bg-indigo-50 border-indigo-200';
                     
  const Icon = isHigh ? CheckCircle : isLow ? AlertTriangle : Sparkles;

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${colorClass}`}>
      <Icon className="w-3.5 h-3.5" />
      AI Confidence: {label}
    </span>
  );
}

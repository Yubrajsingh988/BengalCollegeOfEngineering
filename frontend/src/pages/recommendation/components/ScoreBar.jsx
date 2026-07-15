import { motion } from 'framer-motion';

export default function ScoreBar({ label, score, colorClass = "bg-[#635BFF]", tooltip }) {
  const safeScore = Math.max(0, Math.min(100, Number(score) || 0));
  
  return (
    <div className="flex flex-col gap-1.5" title={tooltip}>
      <div className="flex justify-between items-end">
        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">{label}</span>
        <span className="text-xs font-semibold text-slate-700">{safeScore}%</span>
      </div>
      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden w-full">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${safeScore}%` }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className={`h-full rounded-full ${colorClass}`} 
        />
      </div>
    </div>
  );
}

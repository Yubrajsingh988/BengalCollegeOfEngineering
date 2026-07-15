import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { PlayCircle, Target, Users, BookOpen } from 'lucide-react';
import ScoreBar from './ScoreBar';

export default function LearningMatchCard({ item, index }) {
  const resource = item.resource || item;
  const pct = item.matchScore || 0;
  
  const categoryScores = item.categoryScores || {};
  const tags = resource.tags || [];

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: index * 0.05 }}
      className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition-all group flex flex-col h-full"
    >
      <div className="flex justify-between items-start mb-3">
        <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 text-[10px] font-black uppercase tracking-wider rounded">
          {resource.type || 'Course'}
        </span>
        <div className={`text-lg font-black ${pct >= 70 ? 'text-emerald-600' : pct >= 50 ? 'text-indigo-600' : 'text-amber-600'}`}>
          {pct}%
        </div>
      </div>
      
      <h3 className="font-bold text-slate-900 group-hover:text-indigo-600 transition-colors mb-2 line-clamp-2">
        {resource.title}
      </h3>
      <p className="text-xs text-slate-500 font-medium mb-4 line-clamp-2 flex-grow">
        {resource.description || 'Enhance your skills with this recommended learning resource.'}
      </p>

      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-4">
          {tags.slice(0, 3).map(tag => (
            <span key={tag} className="px-1.5 py-0.5 bg-slate-100 text-slate-600 text-[10px] font-bold rounded">{tag}</span>
          ))}
        </div>
      )}

      <div className="space-y-2 pt-4 border-t border-slate-100 mb-5">
        <ScoreBar label="Skill Gap Match" score={categoryScores.skillGapMatch} colorClass="bg-amber-500" />
        <ScoreBar label="Career Relevance" score={categoryScores.careerRelevance} colorClass="bg-indigo-500" />
        <ScoreBar label="Academic Fit" score={categoryScores.academicFit} colorClass="bg-indigo-300" />
      </div>

      <Link to={`/learning/${resource._id}`} className="mt-auto w-full py-2.5 flex items-center justify-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg transition-colors shadow-md">
        <PlayCircle className="w-4 h-4" /> Start Learning
      </Link>
    </motion.div>
  );
}

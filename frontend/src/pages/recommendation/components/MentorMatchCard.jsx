import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Target, Users, Star, Clock, CalendarDays } from 'lucide-react';
import Avatar from '../../../components/ui/Avatar';
import WhyRecommended from './WhyRecommended';
import ScoreBar from './ScoreBar';

export default function MentorMatchCard({ item, index }) {
  const mentor = item.mentor || item;
  const pct = item.matchScore || 0;
  
  const categoryScores = item.categoryScores || {};

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: index * 0.05 }}
      className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition-all group"
    >
      <div className="flex flex-col h-full">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <Avatar src={mentor.profilePicture} alt={mentor.name} className="w-12 h-12 rounded-xl" fallback={mentor.name} />
            <div>
              <Link to={`/mentors/${mentor._id}`} className="font-bold text-slate-900 group-hover:text-indigo-600 transition-colors block">
                {mentor.name}
              </Link>
              <span className="text-xs text-slate-500 font-semibold block">{mentor.currentRole} @ {mentor.company}</span>
            </div>
          </div>
          <div className="text-right">
            <div className={`text-xl font-black ${pct >= 70 ? 'text-emerald-600' : pct >= 50 ? 'text-indigo-600' : 'text-amber-600'}`}>
              {pct}%
            </div>
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Match</span>
          </div>
        </div>

        {/* Domains */}
        {mentor.domains?.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-4">
            {mentor.domains.slice(0, 3).map(d => (
              <span key={d} className="px-2 py-0.5 bg-slate-50 border border-slate-200 text-slate-600 text-[10px] font-bold rounded">{d}</span>
            ))}
          </div>
        )}

        <WhyRecommended categoryScores={categoryScores} type="mentor" />

        {/* Score Bars */}
        <div className="space-y-2 mt-4 pt-4 border-t border-slate-100 flex-grow">
          <ScoreBar label="Domain Match" score={categoryScores.domainMatch} colorClass="bg-indigo-500" />
          <ScoreBar label="Experience" score={categoryScores.experienceScore} colorClass="bg-indigo-400" />
          <ScoreBar label="Availability" score={categoryScores.availabilityScore} colorClass={categoryScores.availabilityScore > 0 ? 'bg-emerald-500' : 'bg-slate-300'} />
          <ScoreBar label="Affinity" score={categoryScores.affinityScore} colorClass="bg-indigo-300" />
        </div>

        {/* Footer actions */}
        <div className="grid grid-cols-2 gap-2 mt-5">
          <Link to={`/mentors/${mentor._id}`} className="py-2 text-center text-xs font-bold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors">
            View Profile
          </Link>
          <button className="py-2 text-center text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors shadow-md">
            Request Session
          </button>
        </div>
      </div>
    </motion.div>
  );
}

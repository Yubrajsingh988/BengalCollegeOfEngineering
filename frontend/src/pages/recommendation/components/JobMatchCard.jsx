import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Target, CheckCircle2, Zap, AlertTriangle, ChevronRight, Briefcase } from 'lucide-react';
import { JOB_CATEGORY_LABELS, EMPLOYMENT_TYPE_LABELS } from '../../../constants/appConstants';
import WhyRecommended from './WhyRecommended';
import ScoreBar from './ScoreBar';

export default function JobMatchCard({ item, index, onApplyClick }) {
  const job = item.job || item;
  // Use the raw matchScore directly (0-100), do NOT multiply by 100
  const pct = item.matchScore || item.score || 0;
  
  const categoryScores = item.categoryScores || {};
  const skillBreakdown = item.skillBreakdown || { requiredSkills: { matched: [], missing: [], partial: [] }, preferredSkills: { matched: [], missing: [] } };
  
  // New backend format: nested under requiredSkills
  const matchedSkills = skillBreakdown.requiredSkills?.matched || [];
  const missingSkills = skillBreakdown.requiredSkills?.missing || [];
  
  const isEligible = item.eligible ?? (categoryScores.eligibilityScore >= 1);
  const ineligibleReasons = item.ineligibleReasons || [];

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: index * 0.05 }}
      className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-all group relative overflow-hidden"
    >
      <div className={`absolute left-0 top-0 bottom-0 w-1 opacity-0 group-hover:opacity-100 transition-opacity ${pct >= 70 ? 'bg-emerald-500' : pct >= 50 ? 'bg-indigo-500' : 'bg-amber-500'}`} />

      <div className="flex flex-col xl:flex-row gap-8">
        
        {/* Left: Job Info & Why */}
        <div className="flex-1 flex flex-col gap-4">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className={`px-2.5 py-1 rounded-md text-[10px] uppercase font-black tracking-wider flex items-center gap-1 ${
                pct >= 85 ? 'bg-emerald-100 text-emerald-800' : 
                pct >= 70 ? 'bg-indigo-100 text-indigo-800' : 
                pct >= 50 ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-800'
              }`}>
                <Target className="w-3 h-3" /> {item.matchLabel || 'Match'}
              </span>
              <span className="text-xs text-slate-500 font-semibold flex items-center gap-1">
                <Briefcase className="w-3.5 h-3.5" /> {job.company}
              </span>
            </div>
            <Link to={`/jobs/${job._id}`} className="text-xl font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
              {job.title}
            </Link>
          </div>

          <div className="flex flex-wrap gap-2">
            {job.category && <span className="px-2 py-1 bg-slate-50 border border-slate-200 text-slate-600 text-[11px] font-bold rounded">{JOB_CATEGORY_LABELS[job.category] || job.category}</span>}
            {job.employmentType && <span className="px-2 py-1 bg-slate-50 border border-slate-200 text-slate-600 text-[11px] font-bold rounded">{EMPLOYMENT_TYPE_LABELS[job.employmentType] || job.employmentType}</span>}
            {job.location && <span className="px-2 py-1 bg-slate-50 border border-slate-200 text-slate-600 text-[11px] font-bold rounded">{job.location}</span>}
          </div>
          
          <WhyRecommended categoryScores={categoryScores} skillBreakdown={skillBreakdown} type="job" />

          {/* Eligibility & Skills */}
          <div className="space-y-3 mt-auto pt-4 border-t border-slate-100">
            {isEligible ? (
              <div className="flex items-center gap-1.5 text-emerald-700 text-xs font-bold bg-emerald-50 w-fit px-2 py-1 rounded">
                <CheckCircle2 className="w-3.5 h-3.5" /> Eligible to apply
              </div>
            ) : (
              <div className="flex flex-col gap-1 text-xs">
                <div className="flex items-center gap-1.5 text-rose-700 font-bold bg-rose-50 w-fit px-2 py-1 rounded mb-1">
                  <AlertTriangle className="w-3.5 h-3.5" /> Does not meet all requirements
                </div>
                {ineligibleReasons.map((reason, i) => (
                  <span key={i} className="text-rose-600 font-medium pl-2 border-l-2 border-rose-200">{reason}</span>
                ))}
              </div>
            )}
            
            {matchedSkills.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-2">
                <span className="text-[11px] text-slate-500 w-full mb-0.5 font-bold uppercase tracking-wider">Matched Skills</span>
                {matchedSkills.map(s => <span key={s} className="px-2 py-0.5 rounded text-emerald-700 bg-emerald-50 text-[11px] font-bold border border-emerald-100">{s}</span>)}
              </div>
            )}
          </div>
        </div>

        {/* Right: AI Score Breakdown */}
        <div className="w-full xl:w-72 bg-slate-50 rounded-xl p-5 border border-slate-100 flex flex-col justify-between shrink-0">
          <div>
            <div className="flex items-end justify-between mb-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Overall Match</span>
              <span className={`text-2xl font-black ${pct >= 70 ? 'text-[#16A34A]' : pct >= 50 ? 'text-indigo-600' : 'text-[#F59E0B]'}`}>{pct}%</span>
            </div>
            
            <div className="space-y-3 mt-6">
              <ScoreBar label="Required Skills" score={categoryScores.requiredSkills} colorClass={categoryScores.requiredSkills >= 80 ? 'bg-emerald-500' : 'bg-indigo-400'} />
              {job.preferredSkills?.length > 0 && <ScoreBar label="Preferred Skills" score={categoryScores.preferredSkills} colorClass="bg-slate-400" />}
              <ScoreBar label="Resume Match" score={categoryScores.resumeScore} colorClass={categoryScores.resumeScore >= 70 ? 'bg-emerald-500' : 'bg-indigo-400'} />
              <ScoreBar label="Projects Match" score={categoryScores.projectsScore} colorClass="bg-indigo-400" />
              <ScoreBar label="Experience" score={categoryScores.experienceScore} colorClass="bg-indigo-400" />
            </div>

            {missingSkills.length > 0 && (
              <div className="text-xs pt-4 border-t border-slate-200 mt-4">
                <span className="text-slate-500 block mb-2 font-bold uppercase tracking-wider">Missing Skills to Learn</span>
                <div className="flex gap-1.5 flex-wrap">
                  {missingSkills.slice(0, 4).map(s => <Link to="/recommendation#learning" key={s} className="text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded font-bold border border-rose-100 hover:bg-rose-100 transition-colors">{s}</Link>)}
                  {missingSkills.length > 4 && <span className="text-slate-500 font-bold px-1 py-0.5">+{missingSkills.length - 4} more</span>}
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2 mt-6">
            <Link to={`/jobs/${job._id}`} className="w-full py-2 bg-white border border-slate-200 hover:border-slate-300 text-slate-700 text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-sm">
              Review Details
            </Link>
            {isEligible && (
              <button onClick={() => onApplyClick && onApplyClick(job._id)} className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg transition-colors flex items-center justify-center shadow-[0_2px_10px_rgb(79,70,229,0.3)]">
                Quick Apply <ChevronRight className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

      </div>
    </motion.div>
  );
}

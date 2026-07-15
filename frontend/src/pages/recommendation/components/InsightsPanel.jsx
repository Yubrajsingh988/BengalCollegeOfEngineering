import { Link } from 'react-router-dom';
import { Sparkles, AlertTriangle, FileText, PlayCircle, Activity } from 'lucide-react';
import { motion } from 'framer-motion';

import { useMemo } from 'react';

export default function InsightsPanel({ meta, jobs = [], hasResume = true }) {
  const profileCompletion = meta?.profileCompletion || 0;
  
  // Compute top missing skills from visible jobs
  const topMissingSkills = useMemo(() => {
    const missingSkillsMap = {};
    jobs.forEach(item => {
      const missing = item?.skillBreakdown?.requiredSkills?.missing || [];
      missing.forEach(skill => {
        missingSkillsMap[skill] = (missingSkillsMap[skill] || 0) + 1;
      });
    });
    
    return Object.entries(missingSkillsMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(entry => entry[0]);
  }, [jobs]);

  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, delay: 0.4 }}
      className="w-full lg:w-80 space-y-6 flex-shrink-0"
    >
      <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm lg:sticky lg:top-24">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#635BFF] to-[#8B5CF6] flex items-center justify-center text-white shadow-sm">
              <Sparkles className="w-4 h-4" />
            </div>
            <h2 className="font-bold text-slate-900">Career Insights</h2>
          </div>
          {meta?.servedFromCache && (
            <span className="px-2 py-0.5 bg-slate-100 text-slate-500 text-[10px] uppercase font-bold rounded">Cached</span>
          )}
        </div>

        <div className="space-y-6">
          {/* Completeness */}
          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Profile Health</h3>
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
              <div className="flex justify-between items-end mb-2">
                <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">Completeness</span>
                <span className="text-sm font-extrabold text-[#635BFF]">{profileCompletion}%</span>
              </div>
              <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden mb-3">
                <div className="h-full bg-gradient-to-r from-[#635BFF] to-[#8B5CF6] rounded-full" style={{ width: `${profileCompletion}%` }} />
              </div>
              {profileCompletion < 100 && (
                 <Link to="/profile" className="text-xs text-[#635BFF] font-semibold hover:underline">Complete profile to 100% &gt;</Link>
              )}
            </div>
          </div>

          {/* Missing Resume Alert */}
          {!hasResume && (
            <div>
              <h3 className="text-xs font-bold text-red-500 uppercase tracking-wider mb-3 flex items-center gap-1.5"><AlertTriangle className="w-3.5 h-3.5"/> Action Required</h3>
              <div className="p-4 bg-red-50 rounded-xl border border-red-100">
                <p className="text-xs text-red-700 font-medium mb-3">You haven't uploaded a resume. This limits your match scores across all jobs.</p>
                <Link to="/profile" className="flex items-center justify-center gap-1.5 w-full py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold transition-colors">
                  <FileText className="w-3.5 h-3.5" /> Upload Resume
                </Link>
              </div>
            </div>
          )}

          {/* Skill Gaps */}
          {topMissingSkills.length > 0 && (
            <div>
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-1.5"><Activity className="w-3.5 h-3.5"/> Skill Gaps Identified</h3>
              <div className="p-4 bg-amber-50 rounded-xl border border-amber-100">
                <p className="text-xs text-amber-800 font-medium mb-3 leading-relaxed">
                  These skills are frequently required in jobs you are matching with, but are missing from your profile:
                </p>
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {topMissingSkills.map(s => (
                    <span key={s} className="px-2 py-1 bg-white text-amber-700 border border-amber-200 rounded text-xs font-bold">{s}</span>
                  ))}
                </div>
                <Link to="/recommendation#learning" className="flex items-center gap-1.5 text-xs font-bold text-amber-700 hover:text-amber-800 transition-colors">
                  <PlayCircle className="w-3.5 h-3.5" /> View Learning Paths
                </Link>
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-slate-100 flex justify-between items-center text-xs text-slate-500 font-medium">
            <span>Scanned: {meta?.scannedJobs || meta?.scannedMentors || meta?.scannedResources || 0}</span>
            <Link to="/profile" className="text-[#635BFF] font-semibold hover:underline">Update Profile Settings</Link>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

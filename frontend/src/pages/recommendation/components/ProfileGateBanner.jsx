import { Link } from 'react-router-dom';
import { Target, ChevronRight, Lock } from 'lucide-react';

export default function ProfileGateBanner({ meta }) {
  const profileCompletion = meta?.profileCompletion || 0;
  const requiredCompletion = meta?.requiredCompletion || 60;
  
  return (
    <div className="bg-white rounded-3xl p-10 md:p-16 text-center border border-slate-200 shadow-sm max-w-3xl mx-auto my-8">
      <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6 border border-slate-100">
        <Lock className="w-10 h-10 text-slate-400" />
      </div>
      <h2 className="text-2xl font-bold text-slate-900 mb-3">Unlock AI Recommendations</h2>
      <p className="text-slate-500 mb-8 max-w-lg mx-auto">
        {meta?.message || `Your Career Assistant needs more data to find your perfect matches. Complete your profile to at least ${requiredCompletion}% to unlock personalized, high-accuracy recommendations.`}
      </p>
      
      <div className="max-w-md mx-auto mb-8 bg-slate-50 rounded-xl p-5 border border-slate-100">
        <div className="flex justify-between items-end mb-2">
          <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">Profile Completeness</span>
          <span className="text-sm font-extrabold text-[#635BFF]">{profileCompletion}%</span>
        </div>
        <div className="h-2.5 bg-slate-200 rounded-full overflow-hidden">
          <div className="h-full bg-gradient-to-r from-[#635BFF] to-[#8B5CF6] rounded-full" style={{ width: `${profileCompletion}%` }} />
        </div>
        <p className="text-[11px] text-slate-500 mt-3 font-medium text-left leading-relaxed">
          Add your education, experience, and top skills in your profile settings to reach the minimum threshold.
        </p>
      </div>

      <Link to="/profile" className="inline-flex items-center gap-2 px-8 py-3.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-xl transition-all shadow-md hover:shadow-lg">
        Complete Profile <ChevronRight className="w-4 h-4" />
      </Link>
    </div>
  );
}

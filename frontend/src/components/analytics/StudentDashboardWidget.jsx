import React from 'react';
import { Link } from 'react-router-dom';
import { useCareerScore } from '../../hooks/useCareerScore';
import { formatDistanceToNow } from 'date-fns';
import { ChevronRight, Code, Briefcase, BookOpen, Activity, Target } from 'lucide-react';

const StudentDashboardWidget = () => {
  const { data, isLoading, isError } = useCareerScore();

  if (isLoading) {
    return (
      <div className="bg-white rounded-2xl shadow-sm p-5 border border-slate-200 flex flex-col items-center justify-center space-y-4 animate-pulse">
        <div className="w-20 h-20 rounded-full bg-slate-200"></div>
        <div className="h-4 bg-slate-200 rounded w-1/2"></div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="bg-white rounded-2xl shadow-sm p-5 border border-slate-200 text-center text-red-500 text-sm">
        Failed to load Career Score.
      </div>
    );
  }

  const { careerScore = 0, stats, lastComputedAt } = data || {};
  const isPending = !stats;

  const displayStats = stats || {
    skills: 0,
    projects: 0,
    learning: 0,
    activity: 0,
    consistency: 0
  };

  // SVG Circle calculation
  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = isPending ? circumference : circumference - (careerScore / 100) * circumference;
  
  // Color logic
  const getScoreColor = (score) => {
    if (score >= 75) return 'text-emerald-600';
    if (score >= 50) return 'text-amber-500';
    return 'text-red-500';
  };
  
  const getStrokeColor = (score) => {
    if (score >= 75) return 'stroke-emerald-500';
    if (score >= 50) return 'stroke-amber-500';
    return 'stroke-red-500';
  };

  const getStatusText = (score) => {
    if (score >= 75) return { title: 'Excellent', desc: "You're in the top 18% of BCET students. Keep it up! You're on the right track." };
    if (score >= 50) return { title: 'Good', desc: "You're doing well. Try to improve your projects." };
    return { title: 'Needs Work', desc: "You need to focus on learning and building projects." };
  };

  const status = getStatusText(careerScore);

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="p-5">
        <div className="flex justify-between items-center mb-5">
          <h3 className="text-[15px] font-extrabold text-slate-900">Career Score</h3>
          <span className="text-[11px] text-slate-500 font-medium">
            {isPending ? 'Pending' : (lastComputedAt ? `Updated ${formatDistanceToNow(new Date(lastComputedAt), { addSuffix: true })}` : 'Updated recently')}
          </span>
        </div>
        
        <div className="flex items-center gap-4 mb-6">
          {/* Radial Progress */}
          <div className="relative flex items-center justify-center flex-shrink-0">
            <svg className="w-20 h-20 transform -rotate-90">
              <circle
                className="text-slate-100 stroke-current"
                strokeWidth="6"
                cx="40"
                cy="40"
                r={radius}
                fill="transparent"
              />
              {!isPending && (
                <circle
                  className={`${getStrokeColor(careerScore)} transition-all duration-1000 ease-out`}
                  strokeWidth="6"
                  strokeLinecap="round"
                  cx="40"
                  cy="40"
                  r={radius}
                  fill="transparent"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                />
              )}
            </svg>
            <div className="absolute flex flex-col items-center justify-center text-center">
              {isPending ? (
                <span className="text-slate-400 font-bold text-sm">N/A</span>
              ) : (
                <>
                  <span className={`text-[22px] font-black leading-none tracking-tight ${getScoreColor(careerScore)}`}>
                    {Math.round(careerScore)}
                  </span>
                  <span className="text-[10px] font-bold text-slate-400">/100</span>
                </>
              )}
            </div>
          </div>

          <div className="flex-1">
            {isPending ? (
              <p className="text-[11px] text-slate-600 mt-1 leading-snug font-medium">Tumhara Career Score kal subah tak ready ho jayega — pehle profile complete karo.</p>
            ) : (
              <>
                <p className={`text-[13px] font-extrabold ${getScoreColor(careerScore)}`}>{status.title}</p>
                <p className="text-[11px] text-slate-600 mt-1 leading-snug font-medium">{status.desc}</p>
              </>
            )}
          </div>
        </div>

        <div className="space-y-2.5 mb-5">
          <div className="flex items-center justify-between text-[13px]">
            <div className="flex items-center gap-2.5 text-slate-600">
              <Code className="w-4 h-4 text-slate-400" />
              <span className="font-semibold">Skills</span>
            </div>
            <span className="font-bold text-slate-900">{isPending ? '--' : displayStats.skills}<span className="text-slate-400 text-[10px] font-semibold ml-0.5">/100</span></span>
          </div>
          <div className="flex items-center justify-between text-[13px]">
            <div className="flex items-center gap-2.5 text-slate-600">
              <Briefcase className="w-4 h-4 text-slate-400" />
              <span className="font-semibold">Projects</span>
            </div>
            <span className="font-bold text-slate-900">{isPending ? '--' : displayStats.projects}<span className="text-slate-400 text-[10px] font-semibold ml-0.5">/100</span></span>
          </div>
          <div className="flex items-center justify-between text-[13px]">
            <div className="flex items-center gap-2.5 text-slate-600">
              <BookOpen className="w-4 h-4 text-slate-400" />
              <span className="font-semibold">Learning</span>
            </div>
            <span className="font-bold text-slate-900">{isPending ? '--' : displayStats.learning}<span className="text-slate-400 text-[10px] font-semibold ml-0.5">/100</span></span>
          </div>
          <div className="flex items-center justify-between text-[13px]">
            <div className="flex items-center gap-2.5 text-slate-600">
              <Activity className="w-4 h-4 text-slate-400" />
              <span className="font-semibold">Activity</span>
            </div>
            <span className="font-bold text-slate-900">{isPending ? '--' : displayStats.activity}<span className="text-slate-400 text-[10px] font-semibold ml-0.5">/100</span></span>
          </div>
          <div className="flex items-center justify-between text-[13px]">
            <div className="flex items-center gap-2.5 text-slate-600">
              <Target className="w-4 h-4 text-slate-400" />
              <span className="font-semibold">Consistency</span>
            </div>
            <span className="font-bold text-slate-900">{isPending ? '--' : displayStats.consistency}<span className="text-slate-400 text-[10px] font-semibold ml-0.5">/100</span></span>
          </div>
        </div>

        <Link 
          to="/analytics" 
          className="inline-flex items-center text-xs font-bold text-primary-700 hover:text-primary-800 transition-colors"
        >
          View detailed breakdown
        </Link>
      </div>
    </div>
  );
};

export default StudentDashboardWidget;

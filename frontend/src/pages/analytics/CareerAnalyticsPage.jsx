import React, { useState, useEffect } from 'react';
import { useCareerScore } from '../../hooks/useCareerScore';
import { getCareerInsight } from '../../api/ai.api';
import { Sparkles, AlertCircle, CheckCircle, ArrowRight, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';

const CareerAnalyticsPage = () => {
  const { data: analyticsData, isLoading: isScoreLoading } = useCareerScore();
  
  const [insight, setInsight] = useState(null);
  const [isInsightLoading, setIsInsightLoading] = useState(false);
  const [insightError, setInsightError] = useState(false);
  
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    let timer;
    if (cooldown > 0) {
      timer = setInterval(() => setCooldown((c) => c - 1), 1000);
    }
    return () => clearInterval(timer);
  }, [cooldown]);

  const fetchInsight = async () => {
    if (cooldown > 0) return;
    
    setIsInsightLoading(true);
    setInsightError(false);
    
    try {
      const response = await getCareerInsight();
      if (response.success && response.data) {
        setInsight(response.data);
      } else {
        setInsightError(true);
      }
      setCooldown(300); // 5 min cooldown
    } catch (error) {
      setInsightError(true);
      setCooldown(60); // 1 min cooldown on error to allow retry sooner
    } finally {
      setIsInsightLoading(false);
    }
  };

  if (isScoreLoading) {
    return (
      <div className="max-w-6xl mx-auto p-6 space-y-8 animate-pulse">
        <div className="h-8 bg-gray-200 rounded w-1/4"></div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="h-64 bg-gray-200 rounded-xl"></div>
            <div className="h-48 bg-gray-200 rounded-xl"></div>
          </div>
          <div className="h-96 bg-gray-200 rounded-xl"></div>
        </div>
      </div>
    );
  }

  const { careerScore = 0, breakdown = {}, stats = {} } = analyticsData || {};
  
  const dimensions = [
    { key: 'profileCompletion', label: 'Profile Completion', isEst: false, max: 100 },
    { key: 'skillsVerified', label: 'Skills Verified', isEst: false, max: 20 },
    { key: 'resumeScore', label: 'Resume Score', isEst: false, max: 100 },
    { key: 'learningHours', label: 'Learning Hours', isEst: true, max: 50 },
    { key: 'jobsApplied', label: 'Jobs Applied', isEst: false, max: 20 },
    { key: 'mentorshipSessions', label: 'Mentorship Sessions', isEst: false, max: 10 },
    { key: 'eventsAttended', label: 'Events Attended', isEst: false, max: 10 },
  ];

  // Find lowest dimension percentage
  let lowestDim = null;
  let lowestPct = 101;

  const enrichedDimensions = dimensions.map(d => {
    const rawVal = breakdown[d.key] || 0;
    // Assume breakdown values might be raw numbers or percentages depending on backend,
    // The spec says breakdown has percentage with it. Let's assume breakdown returns values that are already scaled 0-100 or we can derive it.
    // For safety, assuming breakdown[key] is 0-100 for score calculation.
    const pct = rawVal; 
    
    if (pct < lowestPct) {
      lowestPct = pct;
      lowestDim = d.key;
    }
    
    return { ...d, percentage: pct };
  });

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Career Analytics</h1>
        <p className="text-gray-500 mt-2">Track your progress and get AI-powered insights to land your dream job.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Breakdown & Stats */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Breakdown Card */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <h2 className="text-xl font-semibold mb-6 flex items-center justify-between">
              <span>Score Breakdown</span>
              <span className="text-sm font-normal px-3 py-1 bg-indigo-50 text-indigo-700 rounded-full">
                Overall: {Math.round(careerScore)}/100
              </span>
            </h2>
            
            <div className="space-y-5">
              {enrichedDimensions.map((dim) => (
                <div key={dim.key}>
                  <div className="flex justify-between items-end mb-1">
                    <span className="text-sm font-medium text-gray-700 flex items-center gap-2">
                      {dim.label}
                      {dim.isEst && <span className="text-[10px] uppercase bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded">Est.</span>}
                      {dim.key === lowestDim && (
                        <span className="text-xs text-red-500 bg-red-50 px-2 py-0.5 rounded-full">
                          Sabse kamzor area
                        </span>
                      )}
                    </span>
                    <span className="text-sm text-gray-500">{Math.round(dim.percentage)}%</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2">
                    <div 
                      className={`h-2 rounded-full ${dim.percentage >= 50 ? 'bg-teal-500' : 'bg-amber-500'}`}
                      style={{ width: `${Math.max(0, Math.min(100, dim.percentage))}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Raw Stats Table */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <h2 className="text-xl font-semibold mb-4">Raw Activity Stats</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-gray-500 uppercase bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 rounded-tl-lg rounded-bl-lg">Metric</th>
                    <th className="px-4 py-3 rounded-tr-lg rounded-br-lg text-right">Value</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-900">Profile Completeness</td>
                    <td className="px-4 py-3 text-right text-gray-600">{stats?.profileCompleteness || 0}%</td>
                  </tr>
                  <tr className="border-b border-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-900">Skills Verified</td>
                    <td className="px-4 py-3 text-right text-gray-600">{stats?.skillsVerifiedCount || 0} skills</td>
                  </tr>
                  <tr className="border-b border-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-900 flex items-center gap-2">
                      Learning Hours
                      <span className="text-[10px] uppercase bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded">Est.</span>
                    </td>
                    <td className="px-4 py-3 text-right text-gray-600">{stats?.learningHours || 0} hrs</td>
                  </tr>
                  <tr className="border-b border-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-900">Jobs Applied</td>
                    <td className="px-4 py-3 text-right text-gray-600">{stats?.jobsAppliedCount || 0} applications</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-gray-900">Mentorship Sessions</td>
                    <td className="px-4 py-3 text-right text-gray-600">{stats?.mentorshipSessionsCount || 0} sessions</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

        </div>

        {/* Right Column: AI Insight Card */}
        <div className="lg:col-span-1">
          <div className="bg-gradient-to-br from-indigo-50 to-purple-50 p-6 rounded-xl border border-indigo-100 h-full flex flex-col relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10">
              <Sparkles className="w-24 h-24 text-indigo-500" />
            </div>
            
            <div className="flex items-center gap-2 mb-6 relative z-10">
              <div className="p-2 bg-indigo-100 rounded-lg">
                <Sparkles className="w-5 h-5 text-indigo-600" />
              </div>
              <h2 className="text-lg font-bold text-indigo-900">AI Insight</h2>
            </div>

            {insight ? (
              <div className="space-y-5 relative z-10 flex-grow">
                <div>
                  <p className="text-gray-700 text-sm leading-relaxed">{insight.summary}</p>
                </div>
                
                {insight.strengths && insight.strengths.length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Strengths</h4>
                    <ul className="space-y-1">
                      {insight.strengths.map((str, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-sm text-gray-700">
                          <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                          <span>{str}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                
                {insight.gaps && insight.gaps.length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Areas for Improvement</h4>
                    <ul className="space-y-1">
                      {insight.gaps.map((gap, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-sm text-gray-700">
                          <AlertCircle className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
                          <span>{gap}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                
                {insight.nextActions && insight.nextActions.length > 0 && (
                  <div className="pt-4 border-t border-indigo-100/50">
                    <h4 className="text-xs font-bold text-indigo-900 uppercase tracking-wider mb-3">Recommended Next Steps</h4>
                    <div className="space-y-2">
                      {insight.nextActions.map((action, idx) => (
                        <Link 
                          key={idx}
                          to={action.url || '#'} 
                          className="flex items-center justify-between p-3 bg-white rounded-lg border border-indigo-50 hover:border-indigo-200 transition-colors group"
                        >
                          <span className="text-sm font-medium text-indigo-900">{action.label}</span>
                          <ArrowRight className="w-4 h-4 text-indigo-400 group-hover:text-indigo-600 group-hover:translate-x-1 transition-transform" />
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : insightError ? (
              <div className="flex flex-col items-center justify-center flex-grow py-8 text-center relative z-10">
                <AlertCircle className="w-8 h-8 text-amber-500 mb-3" />
                <p className="text-sm text-gray-600 mb-2">
                  AI insight abhi unavailable hai. Tumhara score aur breakdown upar accurate hai.
                </p>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center flex-grow py-12 text-center relative z-10">
                <p className="text-sm text-gray-600 mb-6">
                  Get personalized AI recommendations based on your recent platform activity.
                </p>
                <button
                  onClick={fetchInsight}
                  disabled={isInsightLoading || cooldown > 0}
                  className="bg-indigo-600 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shadow-sm"
                >
                  {isInsightLoading ? (
                    <><RefreshCw className="w-4 h-4 animate-spin" /> Generating...</>
                  ) : cooldown > 0 ? (
                    `Wait ${Math.floor(cooldown/60)}:${(cooldown%60).toString().padStart(2, '0')}`
                  ) : (
                    <><Sparkles className="w-4 h-4" /> Generate Insight</>
                  )}
                </button>
              </div>
            )}
            
            {(insight || insightError) && (
              <div className="mt-6 pt-4 border-t border-indigo-100/50 flex justify-center relative z-10">
                <button
                  onClick={fetchInsight}
                  disabled={isInsightLoading || cooldown > 0}
                  className="text-xs font-medium text-indigo-600 hover:text-indigo-800 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                >
                  {isInsightLoading ? 'Refreshing...' : cooldown > 0 ? `Try again in ${Math.floor(cooldown/60)}:${(cooldown%60).toString().padStart(2, '0')}` : 'Refresh Insight'}
                </button>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default CareerAnalyticsPage;

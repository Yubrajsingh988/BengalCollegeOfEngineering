import { Link } from "react-router-dom";
import { BookOpen, Sparkles, GraduationCap, UploadCloud, ChevronRight, Activity, Library, Clock, Zap, Map } from "lucide-react";
import { useAuth } from "../../../../hooks/useAuth";
import { useMyLearningStats } from "../../hooks/useLearningAnalytics";
import { useQuery } from "@tanstack/react-query";
import { getAIRoadmap } from "../../../../api/ai.api";
import AIResponsePanel from "../../../../components/ai/AIResponsePanel";

export const LearningHubPage = () => {
  const { user } = useAuth();
  const { data: statsData } = useMyLearningStats();
  const stats = statsData?.data || { totalViews: 0, totalDownloads: 0, engagementScore: 0 };

  const { data: roadmapData, isPending: isPendingRoadmap, error: roadmapError, refetch: refetchRoadmap } = useQuery({
    queryKey: ['ai-roadmap'],
    queryFn: getAIRoadmap
  });
  const roadmap = roadmapData?.data;

  const isStudent = user?.role === 'student';
  const isFaculty = user?.role === 'faculty';

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-8">
      <div className="mb-10">
        <h1 className="text-4xl font-extrabold text-slate-900 mb-3">
          Welcome to the <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-sky-400">Learning Hub</span>
        </h1>
        <p className="text-slate-500 text-lg max-w-2xl">
          Access study materials, structured learning paths, and collaborate with your peers and faculty.
        </p>
      </div>

      {/* Analytics Overview (for user themselves) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        <div className="bg-white border border-indigo-100 rounded-2xl p-6 shadow-lg">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 bg-indigo-50 text-indigo-700 rounded-xl">
              <Activity size={24} />
            </div>
            <div>
              <p className="text-slate-500 text-sm font-medium uppercase tracking-wider">Engagement Score</p>
              <h2 className="text-3xl font-bold text-slate-900">{stats.engagementScore || 0}</h2>
            </div>
          </div>
        </div>
        
        <div className="bg-white border border-sky-100 rounded-2xl p-6 shadow-lg">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 bg-sky-50 text-sky-700 rounded-xl">
              <Library size={24} />
            </div>
            <div>
              <p className="text-slate-500 text-sm font-medium uppercase tracking-wider">Resources Viewed</p>
              <h2 className="text-3xl font-bold text-slate-900">{stats.totalViews || 0}</h2>
            </div>
          </div>
        </div>

        <div className="bg-white border border-purple-100 rounded-2xl p-6 shadow-lg">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 bg-purple-50 text-purple-700 rounded-xl">
              <Clock size={24} />
            </div>
            <div>
              <p className="text-slate-500 text-sm font-medium uppercase tracking-wider">Downloads</p>
              <h2 className="text-3xl font-bold text-slate-900">{stats.totalDownloads || 0}</h2>
            </div>
          </div>
        </div>
      </div>

      {/* AI Learning Roadmap */}
      <div className="mb-10">
        <AIResponsePanel 
          isLoading={isPendingRoadmap}
          error={roadmapError}
          data={roadmap ? { confidence: roadmap.confidence, source: roadmap.source || 'ai' } : null}
          onRetry={() => refetchRoadmap()}
          title="Your AI Learning Roadmap"
        >
          {roadmap && (
            <div className="space-y-4">
              <p className="text-sm text-slate-700 leading-relaxed font-medium">
                {roadmap.summary || "Here is your personalized roadmap based on your recent activity."}
              </p>
              {roadmap.nextSteps?.length > 0 ? (
                <div className="pt-4 border-t border-slate-100/60">
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Next Steps</h4>
                  <div className="space-y-2">
                    {roadmap.nextSteps.map((step, idx) => (
                      <div key={idx} className="flex items-start gap-3 p-3 bg-indigo-50/50 rounded-xl border border-indigo-100/50">
                        <div className="mt-0.5 shrink-0 w-6 h-6 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold text-xs">
                          {idx + 1}
                        </div>
                        <p className="text-sm font-semibold text-indigo-900">{step}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="pt-4 border-t border-slate-100/60 text-center py-4">
                  <Map className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                  <p className="text-sm text-slate-500 font-medium mb-3">You haven't explored enough resources yet.</p>
                  <Link to="/learning/resources" className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-slate-900 rounded-xl text-sm font-bold hover:bg-indigo-700 transition-colors">
                    <BookOpen className="w-4 h-4" /> Browse Resources
                  </Link>
                </div>
              )}
            </div>
          )}
        </AIResponsePanel>
      </div>

      {/* Main Navigation Modules */}
      <h2 className="text-2xl font-bold text-slate-900 mb-6">Explore Modules</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        
        {/* Browse Resources */}
        <Link to="/learning/resources" className="group bg-white border border-slate-200 hover:border-indigo-500/50 rounded-2xl p-6 transition-all hover:shadow-xl hover:-translate-y-1 block">
          <div className="w-12 h-12 bg-indigo-500/10 text-indigo-700 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <BookOpen size={24} />
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-2 group-hover:text-indigo-700 transition-colors">Resources Library</h2>
          <p className="text-slate-500 text-sm mb-6 h-10">Access community-shared documents, videos, and reference links organized by subject.</p>
          <div className="flex items-center text-indigo-700 text-sm font-semibold">
            Browse now <ChevronRight size={16} className="ml-1 group-hover:translate-x-1 transition-transform" />
          </div>
        </Link>

        {/* Learning Paths */}
        <Link to="/learning/paths" className="group bg-white border border-slate-200 hover:border-sky-500/50 rounded-2xl p-6 transition-all hover:shadow-xl hover:-translate-y-1 block">
          <div className="w-12 h-12 bg-sky-500/10 text-sky-700 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <GraduationCap size={24} />
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-2 group-hover:text-sky-700 transition-colors">Learning Paths</h2>
          <p className="text-slate-500 text-sm mb-6 h-10">Follow structured sequences of resources designed by faculty to master a topic.</p>
          <div className="flex items-center text-sky-700 text-sm font-semibold">
            Explore paths <ChevronRight size={16} className="ml-1 group-hover:translate-x-1 transition-transform" />
          </div>
        </Link>

        {/* My Uploads */}
        <Link to="/learning/my-uploads" className="group bg-white border border-slate-200 hover:border-purple-500/50 rounded-2xl p-6 transition-all hover:shadow-xl hover:-translate-y-1 block">
          <div className="w-12 h-12 bg-purple-500/10 text-purple-700 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <UploadCloud size={24} />
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-2 group-hover:text-purple-700 transition-colors">My Uploads</h2>
          <p className="text-slate-500 text-sm mb-6 h-10">Manage resources you've shared. Track their views, downloads, and ratings.</p>
          <div className="flex items-center text-purple-700 text-sm font-semibold">
            Manage uploads <ChevronRight size={16} className="ml-1 group-hover:translate-x-1 transition-transform" />
          </div>
        </Link>
      </div>
      
      {/* Faculty Only Quick Actions */}
      {isFaculty && (
        <div className="mt-12 bg-gradient-to-br from-emerald-900/30 to-[#1a1a2e] border border-emerald-500/20 rounded-2xl p-6 lg:p-8">
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2 mb-6">
            <Sparkles className="text-emerald-700" />
            Faculty Controls
          </h2>
          <div className="flex flex-wrap gap-4">
            <Link to="/learning/manage/verification" className="px-5 py-2.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-700 border border-emerald-500/30 rounded-xl font-medium transition-colors">
              Verify Resources
            </Link>
            <Link to="/learning/manage/paths/build" className="px-5 py-2.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-700 border border-emerald-500/30 rounded-xl font-medium transition-colors">
              Create New Path
            </Link>
          </div>
        </div>
      )}

    </div>
  );
};

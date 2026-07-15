import React, { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Briefcase, Users, BookOpen } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';

import { useAuth } from '../../hooks/useAuth';
import { getResumes } from '../../api/users.api';
import InsightsPanel from './components/InsightsPanel';
import ProfileGateBanner from './components/ProfileGateBanner';

const RecommendedJobsTab = lazy(() => import('./tabs/RecommendedJobsTab'));
const RecommendedMentorsTab = lazy(() => import('./tabs/RecommendedMentorsTab'));
const RecommendedLearningTab = lazy(() => import('./tabs/RecommendedLearningTab'));
const JobApplicationModal = lazy(() => import('../../components/jobs/JobApplicationModal'));

export default function CareerRecommendationCenter() {
  const { user } = useAuth();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState('jobs');
  
  // Shared state for the insights panel, updated by whatever tab is active
  const [activeMeta, setActiveMeta] = useState({});
  const [activeJobs, setActiveJobs] = useState([]); // Needed to compute missing skills in InsightsPanel
  
  const [selectedJobForApply, setSelectedJobForApply] = useState(null);

  // Parse hash to set active tab on mount and hash change
  useEffect(() => {
    const hash = location.hash.replace('#', '');
    if (['jobs', 'mentors', 'learning'].includes(hash)) {
      setActiveTab(hash);
    }
  }, [location.hash]);

  const { data: resumeData } = useQuery({ queryKey: ['my-resumes'], queryFn: getResumes, enabled: !!user });
  const hasResume = resumeData?.data?.resumes?.filter(r => !r.isDeleted).length > 0;

  // The active tab calls this to pass its metadata up to the page level
  const handleMetaUpdate = useCallback((meta, jobs = []) => {
    setActiveMeta(meta);
    if (jobs.length > 0) setActiveJobs(jobs);
  }, []);

  const TABS = [
    { id: 'jobs', label: 'Recommended Jobs', icon: Briefcase },
    { id: 'mentors', label: 'Mentors', icon: Users },
    { id: 'learning', label: 'Learning Paths', icon: BookOpen }
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-12 font-sans selection:bg-indigo-500/20 selection:text-indigo-600">
      
      {/* Premium Hero Section */}
      <div className="relative overflow-hidden bg-[#0f172a] text-white">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-[20%] -right-[10%] w-[70%] h-[140%] bg-gradient-to-b from-indigo-500/20 to-transparent blur-3xl transform rotate-12" />
          <div className="absolute bottom-0 left-[10%] w-[50%] h-[50%] bg-gradient-to-t from-emerald-500/10 to-transparent blur-3xl" />
          <div className="absolute inset-0 opacity-[0.02]" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,1) 1px, transparent 1px)', backgroundSize: '32px 32px' }} />
        </div>
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-20 relative z-10 flex flex-col md:flex-row items-center justify-between gap-10">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-bold text-slate-300 mb-6 uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" /> Career Recommendation Center
            </div>
            <h1 className="text-4xl md:text-5xl font-black tracking-tight mb-4 leading-tight">
              Personalized matches <br/>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-purple-400 to-emerald-400">for your career.</span>
            </h1>
            <p className="text-base text-slate-400 mb-8 leading-relaxed max-w-xl font-medium">
              We analyze your skills, resume, and activity to find opportunities where you'll thrive. Discover explainable job matches, expert mentors, and targeted learning resources.
            </p>
          </motion.div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative z-20 -mt-10">
        
        {/* Tab Navigation */}
        <div className="flex flex-nowrap overflow-x-auto hide-scrollbar bg-white p-1.5 rounded-xl border border-slate-200 shadow-sm w-full md:w-fit mb-8 relative z-30">
          {TABS.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <a
                key={tab.id}
                href={`#${tab.id}`}
                className={`relative flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold transition-colors z-10 ${
                  isActive ? 'text-white' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                {isActive && (
                  <motion.div layoutId="activeTab" className="absolute inset-0 bg-slate-900 rounded-lg -z-10" />
                )}
                <Icon className="w-4 h-4" />
                {tab.label}
              </a>
            );
          })}
        </div>

        {/* Content Layout */}
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          
          {/* Main Tab Content */}
          <div className="flex-1 w-full min-w-0">
            {activeMeta.recommendationsEnabled === false ? (
              <ProfileGateBanner meta={activeMeta} />
            ) : (
              <AnimatePresence mode="wait">
                <Suspense fallback={<div className="animate-pulse bg-white rounded-2xl h-64 border border-slate-100 shadow-sm" />}>
                  {activeTab === 'jobs' && (
                    <motion.div key="jobs" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }}>
                      <RecommendedJobsTab 
                        passMetaToParent={(meta, jobs) => handleMetaUpdate(meta, jobs)} 
                        onApplyClick={setSelectedJobForApply}
                      />
                    </motion.div>
                  )}
                  {activeTab === 'mentors' && (
                    <motion.div key="mentors" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }}>
                      <RecommendedMentorsTab passMetaToParent={handleMetaUpdate} />
                    </motion.div>
                  )}
                  {activeTab === 'learning' && (
                    <motion.div key="learning" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }}>
                      <RecommendedLearningTab passMetaToParent={handleMetaUpdate} />
                    </motion.div>
                  )}
                </Suspense>
              </AnimatePresence>
            )}
          </div>

          {/* Right Sidebar: Insights Panel */}
          {activeMeta.recommendationsEnabled !== false && (
            <InsightsPanel meta={activeMeta} jobs={activeJobs} hasResume={hasResume} />
          )}

        </div>
      </div>

      <Suspense fallback={null}>
        <JobApplicationModal
          isOpen={!!selectedJobForApply}
          onClose={() => setSelectedJobForApply(null)}
          jobId={selectedJobForApply}
        />
      </Suspense>
    </div>
  );
}

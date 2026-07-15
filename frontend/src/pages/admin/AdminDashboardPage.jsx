import { useQuery } from '@tanstack/react-query';
import { Users, FileText, CheckCircle, Target, Activity, TrendingUp, Bot, ShieldAlert } from 'lucide-react';
import adminApi from '../../api/admin.api';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import AnalyticsTrendsChart from '../../components/admin/AnalyticsTrendsChart';

const StatCard = ({ title, value, subtitle, icon: Icon, gradient, delay, onClick }) => (
  <motion.div 
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay, duration: 0.4 }}
    onClick={onClick}
    className={`relative overflow-hidden bg-slate-800/50 backdrop-blur-xl border border-white/10 rounded-2xl p-6 ${onClick ? 'cursor-pointer hover:border-white/20 transition-colors group' : ''}`}
  >
    <div className={`absolute -right-10 -top-10 w-32 h-32 rounded-full opacity-20 blur-2xl ${gradient}`} />
    
    <div className="flex items-center justify-between relative z-10">
      <div>
        <p className="text-sm font-medium text-slate-500 mb-2">{title}</p>
        <div className="flex items-baseline gap-2">
          <h2 className="text-3xl font-black text-white">{value}</h2>
        </div>
      </div>
      <div className={`p-4 rounded-xl bg-gradient-to-br ${gradient} shadow-lg shadow-black/20 ${onClick ? 'group-hover:scale-110 transition-transform duration-300' : ''}`}>
        <Icon size={24} className="text-white" />
      </div>
    </div>
    {subtitle && (
      <div className="mt-6 flex items-center text-sm font-medium text-slate-500 relative z-10">
        <TrendingUp size={16} className="text-emerald-400 mr-2" />
        <span>{subtitle}</span>
      </div>
    )}
  </motion.div>
);

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const { data: overview, isLoading, error } = useQuery({
    queryKey: ['adminDashboardOverview'],
    queryFn: adminApi.getDashboardOverview
  });
  const { data: aiUsage } = useQuery({
    queryKey: ['adminAIUsage', 168],
    queryFn: () => adminApi.getAIUsage({ windowHours: 168 }),
    staleTime: 60_000
  });

  if (isLoading) {
    return (
      <div className="p-8 space-y-8 animate-pulse max-w-7xl mx-auto">
        <div className="h-10 bg-slate-800/50 rounded-lg w-1/4 mb-6"></div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1,2,3,4].map(i => <div key={i} className="h-40 bg-slate-800/50 rounded-2xl"></div>)}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 max-w-7xl mx-auto">
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl flex items-center">
          <ShieldAlert className="mr-3" /> Failed to load dashboard data.
        </div>
      </div>
    );
  }

  const totalUsers = overview?.totalUsers || {};
  const pendingApprovals = overview?.pendingApprovals || 0;
  const today = overview?.todaysActivity || {};
  const entities = overview?.platformEntities || {};
  
  const totalUserCount = Object.values(totalUsers).reduce((a,b) => a+b, 0);

  return (
    <div className="p-6 lg:p-8 space-y-8 max-w-7xl mx-auto">
      <motion.div 
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        className="flex items-center justify-between"
      >
        <div>
          <h1 className="text-3xl font-black bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
            Overview
          </h1>
          <p className="text-slate-500 mt-2 font-medium">Platform statistics and real-time insights.</p>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-6">
        <StatCard
          title="Total Users"
          value={totalUserCount}
          subtitle={`${totalUsers.student || 0} Students | ${totalUsers.faculty || 0} Faculty`}
          icon={Users}
          gradient="from-blue-500 to-cyan-500"
          delay={0.1}
          onClick={() => navigate('/admin/users')}
        />
        <StatCard
          title="Pending Approvals"
          value={pendingApprovals}
          subtitle="Requires immediate action"
          icon={CheckCircle}
          gradient="from-amber-500 to-orange-500"
          delay={0.2}
          onClick={() => navigate('/admin/approvals')}
        />
        <StatCard
          title="Today's Activity"
          value={(today.logins || 0) + (today.registrations || 0)}
          subtitle={`${today.registrations || 0} New signups today`}
          icon={Activity}
          gradient="from-emerald-500 to-teal-500"
          delay={0.3}
        />
        <StatCard
          title="Platform Entities"
          value={(entities.jobs || 0) + (entities.events || 0) + (entities.posts || 0)}
          subtitle={`${entities.posts || 0} Posts | ${entities.jobs || 0} Jobs`}
          icon={Target}
          gradient="from-purple-500 to-pink-500"
          delay={0.4}
        />
        <StatCard
          title="AI Calls"
          value={aiUsage?.totalCalls || 0}
          subtitle={`${aiUsage?.fallbackRatePct || 0}% fallback rate`}
          icon={Bot}
          gradient="from-sky-500 to-indigo-500"
          delay={0.5}
        />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="mt-8"
      >
        <AnalyticsTrendsChart />
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-slate-800/50 backdrop-blur-xl p-6 lg:p-8 rounded-2xl border border-white/10 shadow-xl"
        >
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-xl font-bold text-white flex items-center">
              <Users className="mr-3 h-6 w-6 text-indigo-400"/> 
              Role Distribution
            </h2>
          </div>
          
          <div className="space-y-6">
            {Object.entries(totalUsers).map(([role, count], index) => {
              const percentage = ((count / (totalUserCount || 1)) * 100).toFixed(1);
              return (
                <div key={role} className="group">
                  <div className="flex justify-between items-end mb-2">
                    <span className="capitalize text-sm font-semibold text-slate-300">{role}</span>
                    <span className="text-sm font-bold text-white">{count} <span className="text-slate-500 font-normal">({percentage}%)</span></span>
                  </div>
                  <div className="w-full bg-slate-900/50 rounded-full h-3 overflow-hidden border border-white/5">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${percentage}%` }}
                      transition={{ duration: 1, delay: 0.5 + (index * 0.1), ease: "easeOut" }}
                      className="bg-gradient-to-r from-indigo-500 to-violet-500 h-full rounded-full relative"
                    >
                      <div className="absolute inset-0 bg-white/20 w-full h-full animate-[shimmer_2s_infinite] -skew-x-12" />
                    </motion.div>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-slate-800/50 backdrop-blur-xl p-6 lg:p-8 rounded-2xl border border-white/10 shadow-xl"
        >
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-xl font-bold text-white flex items-center">
              <FileText className="mr-3 h-6 w-6 text-pink-400"/> 
              System Records
            </h2>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            {[
              { label: 'Communities', value: entities.communities || 0, color: 'from-blue-500/20 to-cyan-500/20', text: 'text-cyan-400' },
              { label: 'Mentors', value: entities.mentors || 0, color: 'from-emerald-500/20 to-teal-500/20', text: 'text-teal-400' },
              { label: 'Jobs', value: entities.jobs || 0, color: 'from-amber-500/20 to-orange-500/20', text: 'text-amber-400' },
              { label: 'Events', value: entities.events || 0, color: 'from-purple-500/20 to-pink-500/20', text: 'text-pink-400' },
            ].map((stat, idx) => (
              <motion.div 
                key={idx}
                whileHover={{ scale: 1.02 }}
                className={`p-6 bg-gradient-to-br ${stat.color} rounded-2xl border border-white/5 flex flex-col justify-center`}
              >
                <p className="text-sm font-medium text-slate-500 mb-1">{stat.label}</p>
                <p className={`text-3xl font-black ${stat.text}`}>{stat.value}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="bg-slate-800/50 backdrop-blur-xl p-6 lg:p-8 rounded-2xl border border-white/10 shadow-xl lg:col-span-2"
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-white flex items-center">
              <Bot className="mr-3 h-6 w-6 text-sky-400"/>
              AI System Observability
            </h2>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 bg-slate-900/50 px-3 py-1 rounded-full border border-white/10">Last 7 days</span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
            {[
              { label: 'Total Calls', value: aiUsage?.totalCalls || 0 },
              { label: 'AI Responses', value: aiUsage?.totalAI || 0, color: 'text-emerald-400' },
              { label: 'Fallbacks', value: aiUsage?.totalFallback || 0, color: 'text-amber-400' },
              { label: 'Rate Limited', value: aiUsage?.rateLimited || 0, color: 'text-rose-400' },
              { label: 'Avg Latency', value: `${aiUsage?.avgLatencyMs?.ai || 0}ms` },
            ].map((item) => (
              <div key={item.label} className="rounded-2xl bg-slate-900/50 border border-white/5 p-4 hover:border-white/10 transition-colors">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{item.label}</p>
                <p className={`mt-2 text-2xl font-black ${item.color || 'text-white'}`}>{item.value}</p>
              </div>
            ))}
          </div>

          <div className="space-y-3">
            {(aiUsage?.byAgent || []).slice(0, 5).map((agent) => (
              <div key={agent.agentName} className="flex items-center justify-between rounded-xl bg-slate-900/40 px-4 py-3 border border-white/5 hover:bg-slate-800/60 transition-colors">
                <div>
                  <p className="font-bold text-white capitalize">{agent.agentName.replaceAll('_', ' ')}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs font-medium text-emerald-400">{agent.aiCalls} AI</span>
                    <span className="text-xs text-slate-600">•</span>
                    <span className="text-xs font-medium text-amber-400">{agent.fallbackCalls} Fallback</span>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-black text-sky-300">{agent.totalCalls}</p>
                  <p className="text-xs text-slate-500">{agent.avgLatencyMs || 0}ms avg</p>
                </div>
              </div>
            ))}
            {(!aiUsage?.byAgent || aiUsage.byAgent.length === 0) && (
              <div className="rounded-xl bg-slate-900/40 px-4 py-6 text-center text-sm font-medium text-slate-500 border border-white/5">
                No AI usage logged yet.
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}

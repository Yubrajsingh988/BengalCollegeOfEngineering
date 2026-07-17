import { useQuery } from '@tanstack/react-query';
import { Users, FileText, CheckCircle, Target, Activity, TrendingUp, Bot, ShieldAlert, ArrowUpRight, Clock, ShieldCheck, Zap } from 'lucide-react';
import adminApi from '../../api/admin.api';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import AnalyticsTrendsChart from '../../components/admin/AnalyticsTrendsChart';

const StatCard = ({ title, value, subtitle, icon: Icon, gradient, delay, onClick }) => (
  <motion.div 
    initial={{ opacity: 0, y: 15 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
    onClick={onClick}
    className={`relative overflow-hidden bg-white border border-[#dbe3ef] rounded-[24px] p-6 shadow-sm ${onClick ? 'cursor-pointer hover:border-slate-300 hover:shadow-md transition-all group' : ''}`}
  >
    {/* Top Row */}
    <div className="flex items-start justify-between mb-4">
      <p className="text-[13px] font-bold tracking-wide uppercase text-[#5f728c]">{title}</p>
      <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center shadow-sm`}>
        <Icon size={18} className="text-white" />
      </div>
    </div>
    
    {/* Middle Row (Large Number) */}
    <div className="mb-4">
      <h2 className="text-[32px] leading-tight font-black text-[#102033] tracking-tight">{value}</h2>
    </div>

    {/* Bottom Row (Trend / Subtitle) */}
    {subtitle && (
      <div className="flex items-center text-sm font-medium text-[#5f728c]">
        <div className="flex items-center gap-1 text-emerald-600 mr-2 bg-emerald-50 border border-emerald-100 px-1.5 py-0.5 rounded-md text-xs font-semibold">
          <TrendingUp size={12} />
          <span>Active</span>
        </div>
        <span className="truncate">{subtitle}</span>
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
      <div className="space-y-8 animate-pulse">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-6">
          {[1,2,3,4,5].map(i => <div key={i} className="h-44 bg-white border border-[#dbe3ef] rounded-[24px]"></div>)}
        </div>
        <div className="h-96 bg-white border border-[#dbe3ef] rounded-[24px]"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-600 font-medium p-4 rounded-2xl flex items-center shadow-sm">
        <ShieldAlert className="mr-3" /> Failed to load dashboard data.
      </div>
    );
  }

  const totalUsers = overview?.totalUsers || {};
  const pendingApprovals = overview?.pendingApprovals || 0;
  const today = overview?.todaysActivity || {};
  const entities = overview?.platformEntities || {};
  
  const totalUserCount = Object.values(totalUsers).reduce((a,b) => a+b, 0);

  return (
    <div className="space-y-8">
      
      {/* 1. Overview Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-6">
        <StatCard
          title="Total Users"
          value={totalUserCount}
          subtitle={`${totalUsers.student || 0} Students | ${totalUsers.faculty || 0} Faculty`}
          icon={Users}
          gradient="from-indigo-500 to-indigo-600"
          delay={0.1}
          onClick={() => navigate('/admin/users')}
        />
        <StatCard
          title="Pending Approvals"
          value={pendingApprovals}
          subtitle="Requires attention"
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
          gradient="from-emerald-500 to-emerald-600"
          delay={0.3}
        />
        <StatCard
          title="Platform Content"
          value={(entities.jobs || 0) + (entities.events || 0) + (entities.posts || 0)}
          subtitle={`${entities.posts || 0} Posts | ${entities.jobs || 0} Jobs`}
          icon={FileText}
          gradient="from-violet-500 to-fuchsia-500"
          delay={0.4}
        />
        <StatCard
          title="AI Usage"
          value={aiUsage?.totalCalls || 0}
          subtitle={`${aiUsage?.fallbackRatePct || 0}% fallback rate`}
          icon={Bot}
          gradient="from-cyan-500 to-blue-500"
          delay={0.5}
        />
      </div>

      {/* 2. Platform Activity Chart & Quick Actions */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        
        {/* Activity Chart Area */}
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="xl:col-span-2 bg-white border border-[#dbe3ef] rounded-[24px] shadow-sm overflow-hidden flex flex-col"
        >
          <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <h2 className="text-lg font-bold text-[#102033]">Platform Activity</h2>
            <button className="text-sm font-semibold text-indigo-600 hover:text-indigo-700 transition-colors">View Report &rarr;</button>
          </div>
          <div className="p-6 flex-1">
            <AnalyticsTrendsChart />
          </div>
        </motion.div>

        {/* Action Center / System Health */}
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="flex flex-col gap-6"
        >
          {/* Quick Actions */}
          <div className="bg-white border border-[#dbe3ef] rounded-[24px] p-6 shadow-sm">
            <h2 className="text-lg font-bold text-[#102033] mb-4">Quick Actions</h2>
            <div className="space-y-3">
              <button onClick={() => navigate('/admin/approvals')} className="w-full flex items-center justify-between p-3.5 rounded-[16px] bg-slate-50 border border-slate-200 hover:bg-slate-100 hover:border-slate-300 transition-all group shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-white text-amber-600 shadow-sm border border-slate-100">
                    <Clock size={16} />
                  </div>
                  <span className="text-sm font-bold text-[#102033]">Review Pending Posts</span>
                </div>
                <ArrowUpRight size={18} className="text-slate-400 group-hover:text-[#102033] transition-colors" />
              </button>
              
              <button onClick={() => navigate('/admin/users')} className="w-full flex items-center justify-between p-3.5 rounded-[16px] bg-slate-50 border border-slate-200 hover:bg-slate-100 hover:border-slate-300 transition-all group shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-white text-indigo-600 shadow-sm border border-slate-100">
                    <ShieldCheck size={16} />
                  </div>
                  <span className="text-sm font-bold text-[#102033]">Manage User Roles</span>
                </div>
                <ArrowUpRight size={18} className="text-slate-400 group-hover:text-[#102033] transition-colors" />
              </button>
            </div>
          </div>

          {/* System Health */}
          <div className="bg-white border border-[#dbe3ef] rounded-[24px] p-6 shadow-sm flex-1">
            <h2 className="text-lg font-bold text-[#102033] mb-4">System Health</h2>
            <div className="space-y-4">
              
              <div className="flex items-center justify-between bg-slate-50 p-3 rounded-[16px] border border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                  <span className="text-sm font-bold text-[#102033]">Main API Server</span>
                </div>
                <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-md border border-emerald-100">Operational</span>
              </div>
              
              <div className="flex items-center justify-between bg-slate-50 p-3 rounded-[16px] border border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                  <span className="text-sm font-bold text-[#102033]">Database</span>
                </div>
                <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-md border border-emerald-100">Connected</span>
              </div>
              
              <div className="flex items-center justify-between bg-amber-50/50 p-3 rounded-[16px] border border-amber-100">
                <div className="flex items-center gap-3">
                  <div className="w-2.5 h-2.5 rounded-full bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)] animate-pulse" />
                  <span className="text-sm font-bold text-[#102033]">AI Microservice</span>
                </div>
                <span className="text-xs font-bold text-amber-600 bg-amber-50 px-2 py-1 rounded-md border border-amber-200">Elevated Latency</span>
              </div>

            </div>
          </div>
        </motion.div>
      </div>

      {/* 3. Deep Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pb-6">
        
        {/* Role Distribution */}
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-white border border-[#dbe3ef] p-6 lg:p-8 rounded-[24px] shadow-sm"
        >
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-lg font-bold text-[#102033] flex items-center">
              <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl mr-3 border border-indigo-100">
                <Users size={18} />
              </div>
              Role Distribution
            </h2>
          </div>
          
          <div className="space-y-6">
            {Object.entries(totalUsers).map(([role, count], index) => {
              const percentage = ((count / (totalUserCount || 1)) * 100).toFixed(1);
              return (
                <div key={role} className="group">
                  <div className="flex justify-between items-end mb-2">
                    <span className="capitalize text-[13px] font-bold text-[#5f728c]">{role}</span>
                    <span className="text-sm font-black text-[#102033]">{count} <span className="text-[#5f728c] font-semibold text-xs ml-1">({percentage}%)</span></span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden shadow-inner">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${percentage}%` }}
                      transition={{ duration: 1, delay: 0.5 + (index * 0.1), ease: "easeOut" }}
                      className="bg-gradient-to-r from-indigo-500 to-indigo-600 h-full rounded-full relative"
                    >
                      <div className="absolute inset-0 bg-white/20 w-full h-full animate-[shimmer_2s_infinite] -skew-x-12" />
                    </motion.div>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* AI System Observability */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="bg-white border border-[#dbe3ef] p-6 lg:p-8 rounded-[24px] shadow-sm flex flex-col"
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold text-[#102033] flex items-center">
              <div className="p-2 bg-cyan-50 text-cyan-600 rounded-xl mr-3 border border-cyan-100">
                <Bot size={18} />
              </div>
              AI Observability
            </h2>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#5f728c] bg-slate-50 px-2 py-1 rounded-md border border-slate-200">Last 7 days</span>
          </div>

          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="rounded-[16px] bg-slate-50 border border-slate-200 p-4 shadow-sm">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#5f728c]">Avg Latency</p>
              <p className="mt-1 text-2xl font-black text-[#102033]">{aiUsage?.avgLatencyMs?.ai || 0}ms</p>
            </div>
            <div className="rounded-[16px] bg-amber-50 border border-amber-100 p-4 shadow-sm">
              <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700">Fallbacks</p>
              <p className="mt-1 text-2xl font-black text-amber-600">{aiUsage?.totalFallback || 0}</p>
            </div>
            <div className="rounded-[16px] bg-rose-50 border border-rose-100 p-4 shadow-sm">
              <p className="text-[11px] font-bold uppercase tracking-wider text-rose-700">Rate Limited</p>
              <p className="mt-1 text-2xl font-black text-rose-600">{aiUsage?.rateLimited || 0}</p>
            </div>
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto custom-scrollbar">
            {(aiUsage?.byAgent || []).slice(0, 4).map((agent) => (
              <div key={agent.agentName} className="flex items-center justify-between rounded-xl bg-white p-3 border border-slate-100 hover:border-slate-300 hover:shadow-sm transition-all group">
                <div>
                  <p className="text-sm font-bold text-[#102033] capitalize group-hover:text-indigo-600 transition-colors">{agent.agentName.replaceAll('_', ' ')}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[11px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-md">{agent.aiCalls} AI</span>
                    <span className="text-[11px] font-bold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded-md">{agent.fallbackCalls} Fallback</span>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-black text-[#102033]">{agent.totalCalls}</p>
                  <p className="text-[11px] font-medium text-[#5f728c]">{agent.avgLatencyMs || 0}ms avg</p>
                </div>
              </div>
            ))}
            {(!aiUsage?.byAgent || aiUsage.byAgent.length === 0) && (
              <div className="rounded-xl bg-slate-50 px-4 py-6 text-center text-sm font-bold text-[#5f728c] border border-slate-200 border-dashed">
                No AI usage logged yet.
              </div>
            )}
          </div>
        </motion.div>

      </div>
    </div>
  );
}


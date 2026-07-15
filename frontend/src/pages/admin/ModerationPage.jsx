import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ShieldAlert, Trash2, EyeOff, Archive, AlertTriangle, CheckCircle, RefreshCw, Info } from 'lucide-react';
import adminApi from '../../api/admin.api';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';

export default function ModerationPage() {
  const queryClient = useQueryClient();
  const [targetId, setTargetId] = useState('');

  const { data: reportsData, isLoading } = useQuery({
    queryKey: ['adminReports'],
    queryFn: () => adminApi.getReports()
  });

  const resolveMutation = useMutation({
    mutationFn: (id) => adminApi.resolveReport(id),
    onSuccess: () => {
      toast.success('Report resolved', { style: { background: '#1e293b', color: '#fff' } });
      queryClient.invalidateQueries({ queryKey: ['adminReports'] });
    }
  });

  const directActionMutation = useMutation({
    mutationFn: ({ type, id, reason }) => {
      if (type === 'delete-post') return adminApi.deletePost(id, reason);
      if (type === 'hide-post') return adminApi.hidePost(id, reason);
      if (type === 'suspend-community') return adminApi.suspendCommunity(id, reason);
      if (type === 'disband-community') return adminApi.disbandCommunity(id, reason);
    },
    onSuccess: (_, variables) => {
      toast.success(`${variables.type} action completed`, { style: { background: '#1e293b', color: '#fff' } });
      setTargetId('');
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to complete action', { style: { background: '#1e293b', color: '#fff' } });
    }
  });

  const handleResolve = (id) => {
    resolveMutation.mutate(id);
  };

  const handleDirectAction = (type) => {
    if (!targetId) {
      toast.error('Please enter a Target ID');
      return;
    }
    const reason = window.prompt(`Please enter a reason for ${type}:`);
    if (!reason || reason.length < 5) {
      toast.error('Reason is required (min 5 chars)');
      return;
    }
    directActionMutation.mutate({ type, id: targetId, reason });
  };

  const reports = reportsData?.reports || reportsData || [];

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-8">
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-3xl font-black bg-clip-text text-transparent bg-gradient-to-r from-red-400 to-rose-600">
          Moderation Center
        </h1>
        <p className="text-slate-500 mt-2 font-medium">Review user reports and manage platform content.</p>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Reports Feed */}
        <div className="lg:col-span-2 space-y-6">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="flex items-center justify-between bg-slate-800/50 backdrop-blur-xl border border-white/10 rounded-2xl p-5 shadow-lg"
          >
            <h2 className="text-xl font-bold text-white flex items-center">
              <ShieldAlert className="mr-3 h-6 w-6 text-rose-500" />
              Pending Reports
            </h2>
            <span className="bg-rose-500/20 text-rose-400 border border-rose-500/30 text-sm font-bold px-4 py-1.5 rounded-full shadow-inner">
              {reports.length} pending
            </span>
          </motion.div>

          <div className="space-y-4">
            <AnimatePresence mode="popLayout">
              {isLoading ? (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="bg-slate-800/30 rounded-2xl border border-white/5 flex items-center justify-center h-48"
                >
                  <RefreshCw className="h-8 w-8 text-rose-500 animate-spin" />
                </motion.div>
              ) : reports.length === 0 ? (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="bg-slate-800/30 backdrop-blur-sm rounded-2xl border border-white/5 flex flex-col items-center justify-center text-center h-64 shadow-inner"
                >
                  <div className="p-4 rounded-full bg-emerald-500/10 mb-4 border border-emerald-500/20 shadow-[0_0_30px_rgba(16,185,129,0.15)]">
                    <CheckCircle className="h-10 w-10 text-emerald-500" />
                  </div>
                  <p className="text-lg font-bold text-white">No pending reports.</p>
                  <p className="text-slate-500 font-medium">The platform is safe and sound!</p>
                </motion.div>
              ) : (
                reports.map((report, index) => {
                  const targetId = report.postId?._id || report.commentId?._id || 'Unknown';
                  const targetContent = report.postId?.content || report.commentId?.content || 'Content not available';
                  const reporterName = report.reporterId?.username || 'Unknown';
                  const authorName = report.targetAuthorId?.username || 'Unknown';

                  return (
                  <motion.div 
                    layout
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9, x: -20 }}
                    transition={{ delay: index * 0.05 }}
                    key={report._id} 
                    className="bg-slate-800/50 backdrop-blur-xl p-6 rounded-2xl shadow-xl border border-rose-500/20 relative overflow-hidden group hover:border-rose-500/40 transition-colors"
                  >
                    <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-rose-500 to-red-600" />
                    
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center space-x-3">
                        <span className="px-3 py-1 bg-rose-500/20 text-rose-400 border border-rose-500/30 text-xs font-bold rounded-lg uppercase tracking-wider shadow-sm">
                          {report.targetType}
                        </span>
                        <span className="text-xs text-slate-500 font-mono bg-slate-900/50 px-2 py-1 rounded">ID: {targetId}</span>
                      </div>
                      <span className="text-xs font-medium text-slate-500 bg-slate-900/50 px-3 py-1 rounded-full">{new Date(report.createdAt).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                    </div>

                    <div className="mb-6 bg-slate-900/50 p-5 rounded-xl border border-white/5 relative">
                      <div className="mb-4 pb-4 border-b border-white/10">
                        <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex justify-between items-center">
                          <span>Target Content</span>
                          <span className="bg-slate-800 px-2 py-0.5 rounded text-slate-500">by {authorName}</span>
                        </p>
                        <p className="text-sm text-slate-300 italic line-clamp-3 bg-white/[0.02] p-3 rounded-lg border border-white/5">"{targetContent}"</p>
                      </div>
                      
                      <div className="flex items-start gap-3 bg-rose-500/5 border border-rose-500/10 p-4 rounded-lg">
                        <AlertTriangle className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" />
                        <div>
                          <p className="text-sm text-slate-500 mb-1 font-medium">Report Reason</p>
                          <p className="text-base text-rose-300 font-bold">{report.reason}</p>
                          {report.note && <p className="text-sm text-slate-500 mt-2 italic pl-3 border-l-2 border-rose-500/30">"{report.note}"</p>}
                        </div>
                      </div>

                      <div className="mt-4 text-sm text-slate-500 flex items-center justify-end">
                        <span className="font-medium mr-1 text-slate-600">Reported by:</span> 
                        <span className="text-indigo-400 font-medium">{reporterName}</span>
                      </div>
                    </div>

                    <div className="flex justify-end pt-4 border-t border-white/5">
                      <button
                        onClick={() => handleResolve(report._id)}
                        className="flex items-center px-5 py-2 text-sm font-bold text-white bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/50 rounded-xl transition-all shadow-[0_0_15px_rgba(16,185,129,0.1)] hover:shadow-[0_0_25px_rgba(16,185,129,0.2)]"
                      >
                        <CheckCircle size={18} className="mr-2 text-emerald-400" />
                        Mark as Resolved
                      </button>
                    </div>
                  </motion.div>
                )})
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Right Column: Direct Actions */}
        <div className="space-y-6">
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-slate-800/50 backdrop-blur-xl p-6 rounded-2xl shadow-xl border border-white/10 sticky top-24"
          >
            <h2 className="text-xl font-bold text-white flex items-center mb-2">
              <AlertTriangle className="mr-3 h-6 w-6 text-orange-400" />
              Direct Actions
            </h2>
            <p className="text-sm text-slate-500 font-medium mb-6">Take immediate action on a specific post or community by ID.</p>

            <div className="space-y-5">
              <div>
                <label className="block text-sm font-bold text-slate-300 mb-2">Target ID</label>
                <input
                  type="text"
                  value={targetId}
                  onChange={(e) => setTargetId(e.target.value)}
                  placeholder="Enter Post or Community ID"
                  className="w-full bg-slate-900/50 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-orange-500/50 transition-all shadow-inner"
                />
              </div>

              <div className="pt-5 border-t border-white/10 space-y-3">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Post Actions</p>
                <button
                  onClick={() => handleDirectAction('hide-post')}
                  className="w-full flex items-center justify-center px-4 py-3 text-sm font-bold text-orange-300 bg-orange-500/10 hover:bg-orange-500/20 border border-orange-500/20 rounded-xl transition-all"
                >
                  <EyeOff size={18} className="mr-2" /> Hide Post
                </button>
                <button
                  onClick={() => handleDirectAction('delete-post')}
                  className="w-full flex items-center justify-center px-4 py-3 text-sm font-bold text-red-300 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 rounded-xl transition-all"
                >
                  <Trash2 size={18} className="mr-2" /> Delete Post
                </button>
              </div>

              <div className="pt-5 border-t border-white/10 space-y-3">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Community Actions</p>
                  
                  <div className="relative group/tooltip">
                    <Info size={16} className="text-slate-500 hover:text-slate-300 transition-colors cursor-help" />
                    <div className="absolute right-0 bottom-full mb-3 hidden group-hover/tooltip:block w-64 p-4 bg-slate-900/95 backdrop-blur border border-white/10 text-slate-300 font-medium text-xs rounded-xl shadow-2xl z-10">
                      Both Suspend and Disband actions currently perform the exact same operation (archiving the community). The distinction is purely for audit records.
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => handleDirectAction('suspend-community')}
                  className="w-full flex items-center justify-center px-4 py-3 text-sm font-bold text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20 rounded-xl transition-all"
                >
                  <Archive size={18} className="mr-2" /> Suspend Community
                </button>
                <button
                  onClick={() => handleDirectAction('disband-community')}
                  className="w-full flex items-center justify-center px-4 py-3 text-sm font-bold text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 rounded-xl transition-all"
                >
                  <Trash2 size={18} className="mr-2" /> Disband Community
                </button>
              </div>

            </div>
          </motion.div>
        </div>

      </div>
    </div>
  );
}

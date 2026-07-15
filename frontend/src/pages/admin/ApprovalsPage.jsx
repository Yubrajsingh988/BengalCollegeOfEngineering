import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle, XCircle, RefreshCw, LayoutGrid, List } from 'lucide-react';
import adminApi from '../../api/admin.api';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';

const APPROVAL_TYPES = [
  { id: 'job', label: 'Jobs', color: 'from-amber-500 to-orange-500' },
  { id: 'event', label: 'Events', color: 'from-purple-500 to-pink-500' },
  { id: 'resource', label: 'Resources', color: 'from-blue-500 to-cyan-500' },
  { id: 'mentor', label: 'Mentors', color: 'from-emerald-500 to-teal-500' },
  { id: 'report', label: 'Reports', color: 'from-red-500 to-rose-500' }
];

export default function ApprovalsPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('job');
  const [viewMode, setViewMode] = useState('grid');

  const { data: queueData, isLoading } = useQuery({
    queryKey: ['adminApprovals', activeTab],
    queryFn: () => adminApi.getPendingByType(activeTab)
  });

  const decideMutation = useMutation({
    mutationFn: ({ id, action, reason }) => adminApi.decideApproval(activeTab, id, action, reason),
    onSuccess: () => {
      toast.success('Action recorded successfully', {
        style: { background: '#1e293b', color: '#fff' }
      });
      queryClient.invalidateQueries({ queryKey: ['adminApprovals', activeTab] });
      queryClient.invalidateQueries({ queryKey: ['adminDashboardOverview'] });
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to process action', {
        style: { background: '#1e293b', color: '#fff' }
      });
    }
  });

  const handleDecide = (id, action) => {
    let reason = '';
    if (action === 'reject') {
      reason = window.prompt('Please provide a reason for rejection:');
      if (!reason) {
        toast.error('Reason is required for rejection');
        return;
      }
    } else {
      const confirmAction = window.confirm(`Are you sure you want to approve this item?`);
      if (!confirmAction) return;
    }
    
    decideMutation.mutate({ id, action, reason });
  };

  const items = queueData ? (queueData[`${activeTab}s`] || []) : [];
  const activeColor = APPROVAL_TYPES.find(t => t.id === activeTab)?.color;

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-8">
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
      >
        <div>
          <h1 className="text-3xl font-black bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
            Approval Center
          </h1>
          <p className="text-slate-500 mt-2 font-medium">Review and manage pending items across the platform.</p>
        </div>
        <div className="flex bg-slate-800/50 backdrop-blur-xl border border-white/10 rounded-xl p-1">
          <button 
            onClick={() => setViewMode('grid')}
            className={`p-2 rounded-lg transition-all ${viewMode === 'grid' ? 'bg-white/10 text-white' : 'text-slate-500 hover:text-slate-200 hover:bg-white/5'}`}
          >
            <LayoutGrid size={18} />
          </button>
          <button 
            onClick={() => setViewMode('list')}
            className={`p-2 rounded-lg transition-all ${viewMode === 'list' ? 'bg-white/10 text-white' : 'text-slate-500 hover:text-slate-200 hover:bg-white/5'}`}
          >
            <List size={18} />
          </button>
        </div>
      </motion.div>

      {/* Tabs */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="border-b border-white/10"
      >
        <nav className="-mb-px flex space-x-6 overflow-x-auto hide-scrollbar">
          {APPROVAL_TYPES.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className="relative py-4 px-2 whitespace-nowrap text-sm font-bold transition-colors"
            >
              <span className={`relative z-10 ${activeTab === tab.id ? 'text-white' : 'text-slate-500 hover:text-slate-200'}`}>
                {tab.label}
              </span>
              {activeTab === tab.id && (
                <motion.div
                  layoutId="activeTab"
                  className={`absolute bottom-0 left-0 right-0 h-1 rounded-t-full bg-gradient-to-r ${tab.color}`}
                  initial={false}
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                />
              )}
            </button>
          ))}
        </nav>
      </motion.div>

      {/* Tab Content */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="min-h-[400px]"
      >
        {isLoading ? (
          <div className="flex flex-col justify-center items-center h-64 space-y-4">
            <RefreshCw className="h-8 w-8 text-indigo-400 animate-spin" />
            <span className="text-slate-500 font-medium">Loading pending queue...</span>
          </div>
        ) : items.length === 0 ? (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center h-64 text-center bg-slate-800/20 backdrop-blur-sm border border-white/5 rounded-3xl"
          >
            <div className={`p-5 rounded-2xl mb-4 bg-gradient-to-br ${activeColor} shadow-lg shadow-black/20`}>
              <CheckCircle className="h-10 w-10 text-white" />
            </div>
            <h2 className="text-xl font-bold text-white mb-2">All caught up!</h2>
            <p className="text-slate-500 max-w-sm font-medium">There are no pending {activeTab}s requiring your approval right now.</p>
          </motion.div>
        ) : (
          <motion.div 
            layout
            className={viewMode === 'grid' ? "grid gap-6 md:grid-cols-2 lg:grid-cols-3" : "flex flex-col gap-4"}
          >
            <AnimatePresence mode="popLayout">
              {items.map((item, index) => (
                <motion.div 
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ delay: index * 0.05 }}
                  key={item._id} 
                  className={`bg-slate-800/50 backdrop-blur-xl border border-white/10 rounded-2xl p-6 hover:border-white/20 transition-colors shadow-lg group ${viewMode === 'list' ? 'flex items-center justify-between gap-6' : 'flex flex-col'}`}
                >
                  <div className={viewMode === 'list' ? 'flex-1' : 'mb-6'}>
                    <div className="flex items-center justify-between mb-3">
                      <span className={`text-xs font-bold uppercase tracking-wider text-white bg-gradient-to-r ${activeColor} px-3 py-1 rounded-full shadow-sm`}>
                        {activeTab}
                      </span>
                      <span className="text-xs font-medium text-slate-500">
                        {new Date(item.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                      </span>
                    </div>
                    <h4 className="text-lg font-bold text-white line-clamp-1 mb-2 group-hover:text-indigo-300 transition-colors">
                      {item.title || item.name || item.username || 'Untitled'}
                    </h4>
                    <p className={`text-sm text-slate-500 ${viewMode === 'grid' ? 'line-clamp-2' : 'line-clamp-1'}`}>
                      {item.description || item.bio || item.reason || 'No description provided.'}
                    </p>
                  </div>
                  
                  <div className={`flex items-center gap-3 ${viewMode === 'grid' ? 'pt-4 mt-auto border-t border-white/5' : ''}`}>
                    <button
                      onClick={() => handleDecide(item._id, 'reject')}
                      className="flex-1 flex justify-center items-center px-4 py-2 text-sm font-bold rounded-xl text-slate-300 bg-white/5 hover:bg-red-500/10 hover:text-red-400 border border-white/5 hover:border-red-500/20 transition-all"
                    >
                      <XCircle size={16} className="mr-2" />
                      Reject
                    </button>
                    <button
                      onClick={() => handleDecide(item._id, 'approve')}
                      className={`flex-1 flex justify-center items-center px-4 py-2 text-sm font-bold rounded-xl text-white bg-gradient-to-r ${activeColor} shadow-lg hover:shadow-xl hover:scale-[1.02] transition-all`}
                    >
                      <CheckCircle size={16} className="mr-2" />
                      Approve
                    </button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}

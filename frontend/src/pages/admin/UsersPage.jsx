import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, ShieldAlert, CheckCircle, Ban, RefreshCw, XCircle, MoreVertical, Shield } from 'lucide-react';
import adminApi from '../../api/admin.api';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';

const STATUS_COLORS = {
  active: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  pending: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  suspended: 'bg-red-500/10 text-red-400 border-red-500/20',
  rejected: 'bg-slate-500/10 text-slate-500 border-slate-500/20'
};

const SUSPENSION_COLORS = {
  temporary: 'bg-orange-500/10 text-orange-400 border-orange-500/20',
  permanent: 'bg-red-500/20 text-red-400 border-red-500/30'
};

const ROLE_COLORS = {
  admin: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
  faculty: 'bg-violet-500/10 text-violet-400 border-violet-500/20',
  alumni: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  student: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20'
};

export default function UsersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filters, setFilters] = useState({
    role: '',
    accountStatus: '',
    suspensionType: ''
  });

  useEffect(() => {
    const handler = setTimeout(() => setDebouncedSearch(search), 500);
    return () => clearTimeout(handler);
  }, [search]);

  const { data: usersData, isLoading } = useQuery({
    queryKey: ['adminUsers', filters, debouncedSearch],
    queryFn: () => adminApi.getUsers({ ...filters, search: debouncedSearch })
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, action, reason }) => adminApi.updateUserStatus(id, action, reason),
    onSuccess: () => {
      toast.success('User status updated');
      queryClient.invalidateQueries({ queryKey: ['adminUsers'] });
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to update user');
    }
  });

  const handleAction = (id, action, requiresReason = false) => {
    let reason = '';
    if (requiresReason) {
      reason = window.prompt(`Please enter a reason for ${action}:`);
      if (!reason || reason.length < 5) {
        toast.error('Reason is required and must be at least 5 characters');
        return;
      }
    } else {
      const confirmAction = window.confirm(`Are you sure you want to ${action} this user?`);
      if (!confirmAction) return;
    }
    updateStatusMutation.mutate({ id, action, reason });
  };

  const users = usersData?.users || usersData || [];

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-8">
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
      >
        <div>
          <h1 className="text-3xl font-black bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
            User Management
          </h1>
          <p className="text-slate-500 mt-2 font-medium">Manage platform users, roles, and account statuses.</p>
        </div>
      </motion.div>

      {/* Filters & Search */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-slate-800/50 backdrop-blur-xl p-4 rounded-2xl border border-white/10 flex flex-col md:flex-row gap-4"
      >
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-500" />
          <input 
            type="text" 
            placeholder="Search by username, email or ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-11 pr-4 py-3 bg-slate-900/50 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all"
          />
        </div>
        
        <div className="flex gap-4 overflow-x-auto pb-2 md:pb-0 hide-scrollbar">
          <select 
            value={filters.role} 
            onChange={(e) => setFilters({...filters, role: e.target.value})}
            className="bg-slate-900/50 border border-white/10 rounded-xl px-4 py-3 text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 appearance-none min-w-[140px]"
          >
            <option value="">All Roles</option>
            <option value="student">Student</option>
            <option value="faculty">Faculty</option>
            <option value="alumni">Alumni</option>
            <option value="admin">Admin</option>
          </select>

          <select 
            value={filters.accountStatus} 
            onChange={(e) => setFilters({...filters, accountStatus: e.target.value})}
            className="bg-slate-900/50 border border-white/10 rounded-xl px-4 py-3 text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 appearance-none min-w-[140px]"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="pending">Pending</option>
            <option value="suspended">Suspended</option>
            <option value="rejected">Rejected</option>
          </select>

          <select 
            value={filters.suspensionType} 
            onChange={(e) => setFilters({...filters, suspensionType: e.target.value})}
            className="bg-slate-900/50 border border-white/10 rounded-xl px-4 py-3 text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 appearance-none min-w-[160px] disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={filters.accountStatus && filters.accountStatus !== 'suspended'}
          >
            <option value="">Any Suspension</option>
            <option value="temporary">Temporary</option>
            <option value="permanent">Permanent (Banned)</option>
          </select>
        </div>
      </motion.div>

      {/* Table */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-slate-800/50 backdrop-blur-xl rounded-2xl border border-white/10 overflow-hidden shadow-xl"
      >
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-white/5">
            <thead className="bg-slate-900/50">
              <tr>
                <th className="px-6 py-5 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">User</th>
                <th className="px-6 py-5 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Role</th>
                <th className="px-6 py-5 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-5 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Suspension</th>
                <th className="px-6 py-5 text-right text-xs font-bold text-slate-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              <AnimatePresence mode="popLayout">
                {isLoading ? (
                  <tr>
                    <td colSpan="5" className="px-6 py-12 text-center">
                      <div className="flex justify-center items-center space-x-2 text-indigo-400">
                        <RefreshCw className="animate-spin" size={24} />
                        <span className="font-medium">Loading users...</span>
                      </div>
                    </td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-6 py-12 text-center text-slate-500 font-medium">
                      No users found matching your criteria.
                    </td>
                  </tr>
                ) : (
                  users.map((u, index) => (
                    <motion.tr 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ delay: index * 0.05 }}
                      key={u._id} 
                      className="hover:bg-white/[0.02] transition-colors group"
                    >
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="flex-shrink-0 h-10 w-10">
                            {u.profilePicture ? (
                              <img loading="lazy" className="h-10 w-10 rounded-full object-cover border border-white/10" src={u.profilePicture} alt="" />
                            ) : (
                              <div className="h-10 w-10 rounded-full bg-gradient-to-br from-indigo-500/20 to-violet-500/20 flex items-center justify-center border border-indigo-500/30">
                                <span className="text-indigo-400 font-bold uppercase">{u.username?.charAt(0) || '?'}</span>
                              </div>
                            )}
                          </div>
                          <div className="ml-4 flex flex-col">
                            <span className="text-sm font-bold text-white flex items-center gap-2">
                              {u.username}
                              {u.role === 'admin' && <Shield size={14} className="text-indigo-400" />}
                            </span>
                            <span className="text-sm text-slate-500">{u.email}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border capitalize ${ROLE_COLORS[u.role] || 'bg-slate-500/10 text-slate-500 border-slate-500/20'}`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border capitalize ${STATUS_COLORS[u.accountStatus] || 'bg-slate-500/10 text-slate-500 border-slate-500/20'}`}>
                          {u.accountStatus === 'active' && <CheckCircle size={12} className="mr-1.5" />}
                          {u.accountStatus === 'pending' && <RefreshCw size={12} className="mr-1.5 animate-spin-slow" />}
                          {u.accountStatus === 'suspended' && <ShieldAlert size={12} className="mr-1.5" />}
                          {u.accountStatus}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {u.accountStatus === 'suspended' && u.suspensionType ? (
                          <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border capitalize ${SUSPENSION_COLORS[u.suspensionType] || 'bg-slate-500/10 text-slate-500 border-slate-500/20'}`}>
                            {u.suspensionType}
                          </span>
                        ) : (
                          <span className="text-slate-600 text-sm font-medium px-4">-</span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex items-center justify-end space-x-3 opacity-0 group-hover:opacity-100 transition-opacity">
                          {u.accountStatus === 'pending' && (
                            <>
                              <button onClick={() => handleAction(u._id, 'approve')} className="text-emerald-400 hover:text-emerald-300 p-2 rounded-xl hover:bg-emerald-400/10 transition-all" title="Approve">
                                <CheckCircle size={18} />
                              </button>
                              <button onClick={() => handleAction(u._id, 'reject', true)} className="text-slate-500 hover:text-slate-300 p-2 rounded-xl hover:bg-white/10 transition-all" title="Reject">
                                <XCircle size={18} />
                              </button>
                            </>
                          )}
                          {u.accountStatus === 'active' && u.role !== 'admin' && (
                            <>
                              <button onClick={() => handleAction(u._id, 'suspend', true)} className="text-orange-400 hover:text-orange-300 p-2 rounded-xl hover:bg-orange-400/10 transition-all" title="Suspend">
                                <ShieldAlert size={18} />
                              </button>
                              <button onClick={() => handleAction(u._id, 'ban', true)} className="text-red-400 hover:text-red-300 p-2 rounded-xl hover:bg-red-400/10 transition-all" title="Ban">
                                <Ban size={18} />
                              </button>
                            </>
                          )}
                          {(u.accountStatus === 'suspended' || u.accountStatus === 'rejected') && (
                            <button onClick={() => handleAction(u._id, 'activate')} className="text-indigo-400 hover:text-indigo-300 p-2 rounded-xl hover:bg-indigo-400/10 transition-all" title="Activate / Reinstate">
                              <RefreshCw size={18} />
                            </button>
                          )}
                        </div>
                      </td>
                    </motion.tr>
                  ))
                )}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      </motion.div>
    </div>
  );
}

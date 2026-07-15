import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import adminApi from '../../api/admin.api';
import { FileClock, Filter, Calendar, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function AuditLogsPage() {
  const [filters, setFilters] = useState({
    action: '',
    targetType: '',
    from: '',
    to: ''
  });

  const { data: logsData, isLoading } = useQuery({
    queryKey: ['adminAuditLogs', filters],
    queryFn: () => adminApi.getAuditLogs(filters)
  });

  const logs = logsData?.logs || logsData || [];

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-8">
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-3xl font-black bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-indigo-500">
          Audit Logs
        </h1>
        <p className="text-slate-500 mt-2 font-medium">Read-only history of administrative actions on the platform.</p>
      </motion.div>

      {/* Filters */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-slate-800/50 backdrop-blur-xl p-5 rounded-2xl shadow-xl border border-white/10"
      >
        <div className="flex flex-col xl:flex-row items-center gap-4">
          <div className="flex items-center text-slate-300 mr-2 shrink-0 bg-slate-900/50 px-4 py-2 rounded-xl border border-white/5">
            <Filter size={18} className="mr-2 text-indigo-400" />
            <span className="text-sm font-bold">Filters</span>
          </div>
          
          <div className="flex flex-col md:flex-row gap-4 w-full xl:w-auto flex-1">
            <select 
              value={filters.action} 
              onChange={(e) => setFilters({...filters, action: e.target.value})}
              className="flex-1 min-w-[160px] bg-slate-900/50 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-sm text-slate-200 font-medium appearance-none"
            >
              <option value="">All Actions</option>
              <option value="APPROVE_USER">Approve User</option>
              <option value="REJECT_USER">Reject User</option>
              <option value="SUSPEND_USER">Suspend User</option>
              <option value="BAN_USER">Ban User</option>
              <option value="ACTIVATE_USER">Activate User</option>
              <option value="APPROVE_JOB">Approve Job</option>
              <option value="REJECT_JOB">Reject Job</option>
              <option value="APPROVE_EVENT">Approve Event</option>
              <option value="RESOLVE_REPORT">Resolve Report</option>
              <option value="DELETE_POST">Delete Post</option>
              <option value="HIDE_POST">Hide Post</option>
              <option value="ARCHIVE_COMMUNITY">Archive Community</option>
              <option value="SEND_BROADCAST">Send Broadcast</option>
            </select>

            <select 
              value={filters.targetType} 
              onChange={(e) => setFilters({...filters, targetType: e.target.value})}
              className="flex-1 min-w-[160px] bg-slate-900/50 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-sm text-slate-200 font-medium appearance-none"
            >
              <option value="">All Target Types</option>
              <option value="User">User</option>
              <option value="Job">Job</option>
              <option value="Event">Event</option>
              <option value="Post">Post</option>
              <option value="Community">Community</option>
              <option value="Report">Report</option>
              <option value="Broadcast">Broadcast</option>
            </select>

            <div className="flex items-center space-x-3 w-full md:w-auto bg-slate-900/50 px-4 py-2 rounded-xl border border-white/10">
              <Calendar size={18} className="text-indigo-400" />
              <input 
                type="date"
                value={filters.from}
                onChange={(e) => setFilters({...filters, from: e.target.value})}
                className="bg-transparent border-none text-slate-200 text-sm focus:outline-none focus:ring-0 p-0 font-medium"
              />
              <span className="text-slate-600 font-bold">-</span>
              <input 
                type="date"
                value={filters.to}
                onChange={(e) => setFilters({...filters, to: e.target.value})}
                className="bg-transparent border-none text-slate-200 text-sm focus:outline-none focus:ring-0 p-0 font-medium"
              />
            </div>
          </div>
          
          <button
            onClick={() => setFilters({ action: '', targetType: '', from: '', to: '' })}
            className="w-full xl:w-auto px-6 py-3 text-sm font-bold text-slate-300 bg-white/5 hover:bg-white/10 hover:text-white border border-white/5 rounded-xl transition-all shrink-0"
          >
            Clear Filters
          </button>
        </div>
      </motion.div>

      {/* Table */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-slate-800/50 backdrop-blur-xl rounded-2xl shadow-xl border border-white/10 overflow-hidden"
      >
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-white/5">
            <thead className="bg-slate-900/50">
              <tr>
                <th className="px-6 py-5 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Timestamp</th>
                <th className="px-6 py-5 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Admin</th>
                <th className="px-6 py-5 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Action</th>
                <th className="px-6 py-5 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Target</th>
                <th className="px-6 py-5 text-left text-xs font-bold text-slate-500 uppercase tracking-wider w-1/3">Reason / Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-sm">
              <AnimatePresence mode="popLayout">
                {isLoading ? (
                  <tr>
                    <td colSpan="5" className="px-6 py-16 text-center">
                      <div className="flex justify-center items-center space-x-3 text-indigo-400">
                        <RefreshCw className="animate-spin" size={24} />
                        <span className="font-bold text-base">Loading audit logs...</span>
                      </div>
                    </td>
                  </tr>
                ) : logs.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-6 py-16 text-center">
                      <motion.div 
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="flex flex-col items-center justify-center text-slate-500"
                      >
                        <div className="p-4 bg-slate-800/50 rounded-full mb-4 shadow-inner border border-white/5">
                          <FileClock size={40} className="text-indigo-400/50" />
                        </div>
                        <p className="font-medium text-lg">No audit logs match the current filters.</p>
                      </motion.div>
                    </td>
                  </tr>
                ) : (
                  logs.map((log, index) => (
                    <motion.tr 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      key={log._id} 
                      className="hover:bg-white/[0.02] transition-colors"
                    >
                      <td className="px-6 py-5 whitespace-nowrap">
                        <div className="flex flex-col">
                          <span className="font-bold text-slate-300">{new Date(log.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                          <span className="text-xs text-slate-500 font-medium">{new Date(log.createdAt).toLocaleTimeString()}</span>
                        </div>
                      </td>
                      <td className="px-6 py-5 whitespace-nowrap">
                        <div className="flex flex-col">
                          <span className="font-bold text-indigo-300">{log.adminId?.username || 'System / Unknown'}</span>
                          <span className="text-xs text-slate-500">{log.adminId?.email || 'N/A'}</span>
                        </div>
                      </td>
                      <td className="px-6 py-5 whitespace-nowrap">
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-white/5 text-slate-300 border border-white/10 tracking-wide shadow-sm">
                          {log.action}
                        </span>
                      </td>
                      <td className="px-6 py-5 whitespace-nowrap">
                        <div className="flex flex-col">
                          <span className="text-xs font-bold uppercase tracking-wider text-teal-400 mb-1">{log.targetType}</span>
                          <span className="text-xs font-mono text-slate-500 bg-slate-900/50 px-2 py-0.5 rounded border border-white/5 w-max">{log.targetId}</span>
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <div className="text-slate-500 font-medium line-clamp-2 bg-slate-900/30 p-2 rounded-lg border border-white/5" title={log.reason || '-'}>
                          {log.reason || <span className="text-slate-600 italic">No reason provided</span>}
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

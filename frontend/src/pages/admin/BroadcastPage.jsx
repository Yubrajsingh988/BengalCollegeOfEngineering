import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Radio, Send, Users, Info, BellRing } from 'lucide-react';
import adminApi from '../../api/admin.api';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';

export default function BroadcastPage() {
  const [formData, setFormData] = useState({
    title: '',
    body: '',
    audience: 'all'
  });
  
  const [lastResult, setLastResult] = useState(null);

  const broadcastMutation = useMutation({
    mutationFn: (data) => adminApi.sendBroadcast(data),
    onSuccess: (data) => {
      setLastResult({
        count: data?.recipientCount || 0,
        time: new Date().toLocaleTimeString()
      });
      toast.success('Broadcast sent successfully', { style: { background: '#1e293b', color: '#fff' } });
      setFormData({ title: '', body: '', audience: 'all' });
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to send broadcast', { style: { background: '#1e293b', color: '#fff' } });
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (formData.title.length < 3 || formData.title.length > 150) {
      toast.error('Title must be between 3 and 150 characters');
      return;
    }
    if (formData.body.length < 5 || formData.body.length > 1000) {
      toast.error('Message body must be between 5 and 1000 characters');
      return;
    }
    
    const confirmSend = window.confirm(`Are you sure you want to send this broadcast to ${formData.audience === 'all' ? 'everyone' : `all ${formData.audience}s`}? This cannot be undone.`);
    if (!confirmSend) return;

    broadcastMutation.mutate(formData);
  };

  return (
    <div className="p-6 lg:p-8 max-w-4xl mx-auto space-y-8">
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-3xl font-black bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-cyan-400">
          Platform Broadcast
        </h1>
        <p className="text-slate-500 mt-2 font-medium">Send immediate, high-priority announcements to specific user roles or everyone.</p>
      </motion.div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-slate-800/50 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/10 relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex items-center space-x-4 mb-8 pb-8 border-b border-white/10 relative z-10">
          <div className="bg-gradient-to-br from-indigo-500 to-cyan-500 p-4 rounded-2xl text-white shadow-lg shadow-indigo-500/25">
            <Radio size={28} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">Compose Message</h2>
            <p className="text-sm text-slate-500 font-medium">This is a one-time dispatch. Notifications will be created immediately.</p>
          </div>
        </div>

        <AnimatePresence>
          {lastResult && (
            <motion.div 
              initial={{ opacity: 0, height: 0, marginBottom: 0 }}
              animate={{ opacity: 1, height: 'auto', marginBottom: 32 }}
              exit={{ opacity: 0, height: 0, marginBottom: 0 }}
              className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-5 flex items-start shadow-inner overflow-hidden"
            >
              <Info className="text-emerald-400 mt-0.5 mr-3 flex-shrink-0" size={20} />
              <div>
                <h2 className="text-sm font-bold text-emerald-400">Success! Broadcast Dispatched</h2>
                <p className="text-sm text-emerald-200/70 mt-1 font-medium">
                  Your message was successfully sent to <strong className="text-emerald-300">{lastResult.count}</strong> users at {lastResult.time}.
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <form onSubmit={handleSubmit} className="space-y-6 relative z-10">
          <div className="group">
            <label className="block text-sm font-bold text-slate-300 mb-2 group-focus-within:text-indigo-400 transition-colors">
              Target Audience
            </label>
            <div className="relative">
              <Users className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-500 group-focus-within:text-indigo-400 transition-colors" />
              <select
                value={formData.audience}
                onChange={(e) => setFormData({...formData, audience: e.target.value})}
                className="w-full pl-12 pr-4 py-3.5 bg-slate-900/50 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all appearance-none font-medium"
              >
                <option value="all">Everyone on Platform</option>
                <option value="student">Students Only</option>
                <option value="faculty">Faculty Only</option>
                <option value="alumni">Alumni Only</option>
              </select>
              <div className="absolute inset-y-0 right-0 flex items-center px-4 pointer-events-none">
                <svg className="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
              </div>
            </div>
          </div>

          <div className="group">
            <label className="block text-sm font-bold text-slate-300 mb-2 group-focus-within:text-indigo-400 transition-colors">
              Title <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <BellRing className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-500 group-focus-within:text-indigo-400 transition-colors" />
              <input
                type="text"
                required
                minLength={3}
                maxLength={150}
                placeholder="e.g. System Maintenance Scheduled for Weekend"
                value={formData.title}
                onChange={(e) => setFormData({...formData, title: e.target.value})}
                className="w-full pl-12 pr-4 py-3.5 bg-slate-900/50 border border-white/10 rounded-xl text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all font-medium"
              />
            </div>
            <div className="flex justify-between mt-2 px-1">
              <span className="text-xs text-slate-500 font-medium">This will be the notification heading.</span>
              <span className={`text-xs font-bold ${formData.title.length > 130 ? 'text-rose-400' : 'text-slate-500'}`}>{formData.title.length}/150</span>
            </div>
          </div>

          <div className="group">
            <label className="block text-sm font-bold text-slate-300 mb-2 group-focus-within:text-indigo-400 transition-colors">
              Message Body <span className="text-rose-500">*</span>
            </label>
            <textarea
              required
              minLength={5}
              maxLength={1000}
              rows={6}
              placeholder="Write the full announcement details here..."
              value={formData.body}
              onChange={(e) => setFormData({...formData, body: e.target.value})}
              className="w-full p-4 bg-slate-900/50 border border-white/10 rounded-xl text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all resize-none font-medium custom-scrollbar"
            />
            <div className="flex justify-end mt-2 px-1">
              <span className={`text-xs font-bold ${formData.body.length > 900 ? 'text-rose-400' : 'text-slate-500'}`}>{formData.body.length}/1000</span>
            </div>
          </div>

          <div className="pt-6 mt-6 border-t border-white/10 flex justify-end">
            <button
              type="submit"
              disabled={broadcastMutation.isPending}
              className="group relative flex items-center justify-center px-8 py-3.5 bg-gradient-to-r from-indigo-500 to-cyan-500 text-white font-bold rounded-xl hover:shadow-[0_0_20px_rgba(99,102,241,0.4)] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all overflow-hidden"
            >
              <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out" />
              <span className="relative flex items-center">
                {broadcastMutation.isPending ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Dispatching...
                  </>
                ) : (
                  <>
                    <Send size={20} className="mr-3 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                    Dispatch Broadcast
                  </>
                )}
              </span>
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

import { useState, useEffect } from 'react';
import { getPendingEvents, approveEvent, rejectEvent } from '../../api/events.api';
import dayjs from 'dayjs';
import toast from 'react-hot-toast';
import { Calendar, User, CheckCircle, XCircle, MapPin, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function AdminEvents() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchPendingEvents = async () => {
    try {
      setLoading(true);
      const res = await getPendingEvents();
      setEvents(res.data?.events || []);
    } catch (err) {
      console.error('Error fetching pending events:', err);
      toast.error('Failed to load pending events', { style: { background: '#1e293b', color: '#fff' } });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPendingEvents();
  }, []);

  const handleApprove = async (eventId) => {
    if (!window.confirm('Approve this event for publishing?')) return;
    try {
      await approveEvent(eventId);
      toast.success('Event approved successfully', { style: { background: '#1e293b', color: '#fff' } });
      fetchPendingEvents();
    } catch (err) {
      console.error('Approve error:', err);
      toast.error(err.response?.data?.message || 'Failed to approve event', { style: { background: '#1e293b', color: '#fff' } });
    }
  };

  const handleReject = async (eventId) => {
    const reason = window.prompt('Please provide a reason for rejection (required):');
    if (reason === null) return;
    if (!reason.trim()) {
      toast.error('Rejection reason is required');
      return;
    }
    
    try {
      await rejectEvent(eventId, { rejectionReason: reason });
      toast.success('Event rejected', { style: { background: '#1e293b', color: '#fff' } });
      fetchPendingEvents();
    } catch (err) {
      console.error('Reject error:', err);
      toast.error(err.response?.data?.message || 'Failed to reject event', { style: { background: '#1e293b', color: '#fff' } });
    }
  };

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-8">
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-3xl font-black bg-clip-text text-transparent bg-gradient-to-r from-emerald-400 to-teal-500">
          Pending Events
        </h1>
        <p className="text-slate-500 mt-2 font-medium">Review and approve events submitted by organizers</p>
      </motion.div>

      <AnimatePresence mode="wait">
        {loading ? (
          <motion.div 
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col justify-center items-center py-24 space-y-4"
          >
            <RefreshCw className="h-10 w-10 text-teal-500 animate-spin" />
            <span className="text-slate-500 font-medium text-lg">Loading pending events...</span>
          </motion.div>
        ) : events.length === 0 ? (
          <motion.div 
            key="empty"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="text-center py-16 bg-slate-800/50 backdrop-blur-xl rounded-3xl border border-white/5 shadow-xl flex flex-col items-center"
          >
            <div className="p-5 rounded-full bg-emerald-500/10 mb-5 border border-emerald-500/20 shadow-[0_0_30px_rgba(16,185,129,0.15)]">
              <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">All caught up!</h2>
            <p className="text-slate-500 font-medium">There are no pending events to review.</p>
          </motion.div>
        ) : (
          <motion.div 
            key="list"
            className="grid gap-6 lg:grid-cols-2"
          >
            {events.map((event, index) => (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                key={event._id} 
                className="bg-slate-800/50 backdrop-blur-xl rounded-2xl border border-white/10 overflow-hidden hover:border-teal-500/30 transition-colors shadow-lg flex flex-col group"
              >
                <div className="h-48 relative overflow-hidden bg-slate-900">
                  {event.bannerUrl ? (
                    <img loading="lazy" src={event.bannerUrl} alt={event.title} className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity group-hover:scale-105 duration-500" />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-slate-800 to-slate-900 flex flex-col items-center justify-center border-b border-white/5">
                      <Calendar className="w-12 h-12 text-slate-600 mb-3" />
                      <span className="text-sm font-bold text-slate-500 uppercase tracking-wider">No Banner Image</span>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 to-transparent pointer-events-none" />
                  <div className="absolute bottom-4 left-4 right-4 flex justify-between items-end">
                    <span className="px-3 py-1 bg-amber-500/20 text-amber-400 text-xs font-bold rounded-lg border border-amber-500/30 uppercase tracking-wider backdrop-blur-md">
                      Pending Approval
                    </span>
                    <span className="text-xs font-bold text-white bg-slate-900/50 px-3 py-1 rounded-lg backdrop-blur-md border border-white/10">
                      {event.category}
                    </span>
                  </div>
                </div>
                
                <div className="p-6 flex-grow flex flex-col justify-between relative">
                  <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-teal-500 to-emerald-600 hidden group-hover:block" />
                  <div>
                    <h2 className="text-xl font-bold text-white mb-4 line-clamp-1 group-hover:text-teal-400 transition-colors">{event.title}</h2>
                    
                    <div className="text-sm text-slate-300 space-y-3 mb-6 bg-slate-900/50 p-4 rounded-xl border border-white/5">
                      <p className="flex items-center gap-3">
                        <User className="w-4 h-4 text-slate-500" /> 
                        <span><span className="text-slate-500">By</span> <span className="font-bold text-indigo-300">{event.organizedBy?.name || 'Unknown'}</span> <span className="text-slate-500 text-xs uppercase tracking-wide">({event.organizerRole})</span></span>
                      </p>
                      <p className="flex items-center gap-3">
                        <Calendar className="w-4 h-4 text-slate-500" /> 
                        <span className="font-medium text-slate-300">{dayjs(event.startTime).format('MMMM D, YYYY • h:mm A')}</span>
                      </p>
                      <p className="flex items-center gap-3">
                        <MapPin className="w-4 h-4 text-slate-500" /> 
                        <span className="font-medium text-slate-300">{event.isVirtual ? 'Virtual Event' : event.venue}</span>
                      </p>
                    </div>
                    
                    <div className="mb-6">
                      <p className="text-sm text-slate-500 line-clamp-3 leading-relaxed">{event.description}</p>
                    </div>
                  </div>

                  <div className="flex gap-3 pt-4 border-t border-white/5 mt-auto">
                    <button
                      onClick={() => handleReject(event._id)}
                      className="flex-1 bg-white/5 text-slate-300 py-3 rounded-xl font-bold hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/30 transition-all flex items-center justify-center gap-2 border border-white/5"
                    >
                      <XCircle className="w-5 h-5" /> Reject
                    </button>
                    <button
                      onClick={() => handleApprove(event._id)}
                      className="flex-1 bg-gradient-to-r from-teal-500 to-emerald-500 text-white py-3 rounded-xl font-bold hover:shadow-lg hover:shadow-teal-500/25 hover:scale-[1.02] transition-all flex items-center justify-center gap-2"
                    >
                      <CheckCircle className="w-5 h-5" /> Approve
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

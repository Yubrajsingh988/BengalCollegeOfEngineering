import { useAuth } from '../../hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { LogOut, AlertOctagon, Clock, XCircle, ShieldAlert, Mail } from 'lucide-react';
import { motion } from 'framer-motion';

export default function AccountStatusPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (!user || (user.accountStatus === 'active' && user.emailVerified !== false)) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center bg-slate-50">
        <h2 className="text-2xl font-bold text-slate-900 mb-4">Your account is active.</h2>
        <button onClick={() => navigate('/jobs')} className="btn-primary">Go to Dashboard</button>
      </div>
    );
  }

  const statusConfig = {
    pending: {
      icon: Clock,
      color: 'text-amber-600',
      bg: 'bg-amber-100',
      border: 'border-amber-200',
      title: 'Account Pending Approval',
      message: 'Your account is currently under review by our administration team. This process usually takes 24-48 hours. You will receive an email once approved.',
    },
    rejected: {
      icon: XCircle,
      color: 'text-red-600',
      bg: 'bg-red-100',
      border: 'border-red-200',
      title: 'Account Request Declined',
      message: 'Unfortunately, your account request has been declined. Please contact the administration if you believe this was a mistake.',
    },
    suspended: {
      icon: AlertOctagon,
      color: 'text-orange-600',
      bg: 'bg-orange-100',
      border: 'border-orange-200',
      title: 'Account Suspended',
      message: 'Your account has been temporarily suspended due to a violation of our terms of service or unusual activity. Please contact support.',
    }
  };

  let config = statusConfig[user.accountStatus];

  // If email is not verified and account is active, override config
  if (user.emailVerified === false && user.accountStatus === 'active') {
    config = {
      icon: Mail,
      color: 'text-indigo-600',
      bg: 'bg-indigo-100',
      border: 'border-indigo-200',
      title: 'Email Not Verified',
      message: 'You need to verify your email address to access all features of the platform.',
      action: {
        label: 'Verify Email',
        onClick: () => navigate('/verify-email')
      }
    };
  } else if (!config) {
    config = {
      icon: ShieldAlert,
      color: 'text-slate-600',
      bg: 'bg-slate-100',
      border: 'border-slate-200',
      title: 'Account Restricted',
      message: 'Your account is currently restricted. Please contact support.',
    };
  }

  const Icon = config.icon;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 font-sans bg-[radial-gradient(circle_at_top_left,_rgba(15,118,110,0.08),_transparent_26%),linear-gradient(180deg,_#f8fbfd_0%,_#eef4fb_100%)]">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className={`max-w-md w-full bg-white rounded-2xl shadow-sm p-8 text-center border ${config.border}`}
      >
        <div className={`w-20 h-20 mx-auto rounded-full flex items-center justify-center mb-6 shadow-inner ${config.bg}`}>
          <Icon className={`w-10 h-10 ${config.color}`} />
        </div>
        <h1 className="text-2xl font-black text-slate-900 mb-3 tracking-tight">
          {config.title}
        </h1>
        <p className="text-slate-500 font-medium leading-relaxed mb-8">
          {config.message}
        </p>
        <div className="flex flex-col gap-3">
          {config.action && (
            <button onClick={config.action.onClick} className="btn-primary w-full shadow-lg">
              {config.action.label}
            </button>
          )}
          {user.emailVerified === false && !config.action && (
             <button onClick={() => navigate('/verify-email')} className="btn-primary w-full shadow-lg">
               Verify Email
             </button>
          )}
          {!config.action && (
            <button onClick={() => window.location.href = 'mailto:support@bcetconnect.com'} className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors">
              Contact Support
            </button>
          )}
          <button onClick={handleLogout} className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-semibold text-red-600 hover:bg-red-50 transition-colors mt-2">
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </motion.div>
    </div>
  );
}

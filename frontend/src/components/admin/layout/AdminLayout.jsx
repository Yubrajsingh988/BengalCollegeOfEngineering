import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../../hooks/useAuth';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, Users, FileText, Briefcase, 
  Calendar, Radio, Activity, Settings, ShieldAlert,
  LogOut, Menu, X, Search, Bell, Command
} from 'lucide-react';
import { useState, useEffect } from 'react';

const ADMIN_LINKS = [
  { path: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/admin/users', label: 'Users', icon: Users },
  { path: '/admin/approvals', label: 'Content', icon: FileText },
  { path: '/admin/jobs/approvals', label: 'Jobs', icon: Briefcase },
  { path: '/admin/events', label: 'Events', icon: Calendar },
  { path: '/admin/broadcast', label: 'Broadcast', icon: Radio },
  { path: '/admin/analytics', label: 'AI Analytics', icon: Activity },
  { path: '/admin/settings', label: 'Settings', icon: Settings },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const mainContent = document.getElementById('main-scroll-container');
      if (mainContent) setScrolled(mainContent.scrollTop > 20);
    };
    const mainContent = document.getElementById('main-scroll-container');
    if (mainContent) mainContent.addEventListener('scroll', handleScroll);
    return () => mainContent && mainContent.removeEventListener('scroll', handleScroll);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  const getPageTitle = () => {
    const route = ADMIN_LINKS.find(link => location.pathname.includes(link.path));
    return route ? route.label : 'Overview';
  };

  return (
    <div className="min-h-screen bg-[#f3f6fb] text-[#102033] flex overflow-hidden font-sans selection:bg-indigo-500/30">
      
      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-[#102033]/40 backdrop-blur-sm z-40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Premium Sidebar */}
      <aside 
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-white/90 backdrop-blur-xl border-r border-[#dbe3ef] transform transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] lg:translate-x-0 lg:static lg:flex-shrink-0 flex flex-col shadow-[0_12px_40px_rgba(15,23,42,0.06)] ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-20 flex items-center px-6 border-b border-[#dbe3ef]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-600 flex items-center justify-center shadow-md shadow-indigo-500/20">
              <ShieldAlert size={18} className="text-white" />
            </div>
            <h1 className="text-[17px] font-bold text-[#102033] tracking-wide">
              Command Center
            </h1>
          </div>
          <button 
            onClick={() => setSidebarOpen(false)}
            className="ml-auto lg:hidden text-[#5f728c] hover:text-[#102033] p-2 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-6 px-4 space-y-1 custom-scrollbar">
          <div className="px-3 mb-2 text-xs font-bold tracking-wider text-[#5f728c] uppercase">
            Menu
          </div>
          {ADMIN_LINKS.map((link) => {
            const isActive = location.pathname.includes(link.path);
            return (
              <NavLink
                key={link.path}
                to={link.path}
                className={`group relative flex items-center px-3 py-2.5 text-sm font-semibold rounded-xl transition-all duration-200 ${
                  isActive
                    ? 'text-indigo-700 bg-indigo-50 shadow-sm border border-indigo-100'
                    : 'text-[#5f728c] hover:text-[#102033] hover:bg-slate-100/60'
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="activeNavIndicator"
                    className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-indigo-600 rounded-r-full"
                    initial={false}
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  />
                )}
                <link.icon className={`mr-3 h-[18px] w-[18px] flex-shrink-0 transition-colors duration-200 ${isActive ? 'text-indigo-600' : 'text-[#5f728c] group-hover:text-[#102033]'}`} />
                <span>{link.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* User Profile Footer */}
        <div className="p-4 border-t border-[#dbe3ef]">
          <div className="flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer border border-transparent hover:border-slate-200">
            <img 
              src={`https://ui-avatars.com/api/?name=${user?.username || 'Admin'}&background=e2e8f0&color=475569&size=100`} 
              alt="Admin Avatar" 
              className="w-10 h-10 rounded-full border border-slate-200"
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-[#102033] truncate">{user?.username || 'Administrator'}</p>
              <p className="text-xs text-[#5f728c] font-medium truncate">Platform Admin</p>
            </div>
            <button
              onClick={handleLogout}
              className="p-2 text-[#5f728c] hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
              title="Sign Out"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-screen relative z-10">
        
        {/* Sticky Header */}
        <header className={`sticky top-0 z-30 transition-all duration-300 ${scrolled ? 'bg-white/80 backdrop-blur-xl border-b border-[#dbe3ef] shadow-sm' : 'bg-transparent border-b border-transparent'}`}>
          <div className="flex items-center justify-between h-20 px-8">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden text-[#5f728c] hover:text-[#102033] p-2 rounded-lg hover:bg-slate-100 transition-colors -ml-2"
              >
                <Menu size={24} />
              </button>
              
              <div className="hidden md:flex flex-col">
                <div className="flex items-center gap-2 text-sm text-[#5f728c] font-medium mb-1">
                  <span>Workspace</span>
                  <span className="w-1 h-1 rounded-full bg-[#5f728c]/50" />
                  <span className="text-[#102033] font-semibold">{getPageTitle()}</span>
                </div>
                <h2 className="text-xl font-bold text-[#102033] tracking-tight">
                  {location.pathname === '/admin/dashboard' ? 'Welcome back, Admin.' : getPageTitle()}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-5">
              {/* Search Bar */}
              <div className="hidden lg:flex items-center relative group">
                <Search className="absolute left-3 w-4 h-4 text-[#5f728c] group-focus-within:text-indigo-600 transition-colors" />
                <input 
                  type="text" 
                  placeholder="Search resources..." 
                  className="w-64 bg-white border border-[#dbe3ef] rounded-xl pl-9 pr-12 py-2 text-sm text-[#102033] placeholder-[#5f728c] focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all shadow-sm"
                />
                <div className="absolute right-2 flex items-center gap-1 bg-slate-50 border border-slate-200 rounded px-1.5 py-0.5 pointer-events-none">
                  <Command size={12} className="text-[#5f728c]" />
                  <span className="text-[10px] font-bold text-[#5f728c]">K</span>
                </div>
              </div>

              {/* Status Indicator */}
              <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-xs font-bold text-emerald-700">All Systems Operational</span>
              </div>

              {/* Notifications */}
              <button className="relative p-2 text-[#5f728c] hover:text-[#102033] hover:bg-slate-100 rounded-xl transition-colors">
                <Bell size={20} />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-indigo-600 border-2 border-white" />
              </button>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main id="main-scroll-container" className="flex-1 overflow-y-auto custom-scrollbar relative px-4 md:px-8 pb-12">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-[1440px] mx-auto pt-4"
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}


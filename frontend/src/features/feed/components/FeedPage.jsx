import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import CreatePostBox from "./CreatePostBox";
import PostList from "./PostList";
import { Activity, Sparkles, Users, Pin, Megaphone, Bookmark, ShieldAlert, CheckCircle2, XCircle, Building2 } from "lucide-react";
import { useAuth } from "../../../hooks/useAuth";
import { feedApi } from "../../../api/feedApi";
import { listMentors } from "../../../api/mentorship.api";
import { listPublicCommunities } from "../../../api/community.api";
import { getApprovedEvents } from "../../../api/events.api";
import toast from "react-hot-toast";
import StudentDashboardWidget from "../../../components/analytics/StudentDashboardWidget";

const getGreeting = () => {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning';
  if (h < 17) return 'Good Afternoon';
  return 'Good Evening';
};

const FILTERS = [
  { key: "all", label: "All", icon: Activity },
  { key: "recommended", label: "Recommended", icon: Sparkles },
  { key: "connections", label: "Connections", icon: Users },
  { key: "communities", label: "Communities", icon: Building2 },
  { key: "pinned", label: "Pinned", icon: Pin },
  { key: "announcements", label: "Announcements", icon: Megaphone },
  { key: "saved", label: "Saved", icon: Bookmark }
];

export default function FeedPage() {
  const [activeFilter, setActiveFilter] = useState("all");
  const { user } = useAuth();
  const isAdmin = ["admin"].includes(user?.role);
  const reportsQuery = useQuery({
    queryKey: ["feed-reports"],
    queryFn: () => feedApi.getReports({ status: "pending", limit: 10 }),
    enabled: isAdmin
  });

  const mentorsQuery = useQuery({
    queryKey: ["suggested-mentors"],
    queryFn: () => listMentors({ limit: 3, page: 1 }),
    staleTime: 5 * 60 * 1000
  });

  const communitiesQuery = useQuery({
    queryKey: ["trending-communities"],
    queryFn: () => listPublicCommunities({ limit: 3, sort: "memberCount" }),
    staleTime: 5 * 60 * 1000
  });

  const eventsQuery = useQuery({
    queryKey: ["upcoming-events-sidebar"],
    queryFn: () => getApprovedEvents({ limit: 3, sort: "startDate", upcoming: true }),
    staleTime: 5 * 60 * 1000
  });

  const mentors = mentorsQuery.data?.data?.mentors || [];
  const communities = communitiesQuery.data?.data?.communities || [];
  const upcomingEvents = eventsQuery.data?.data?.events || [];

  const resolveReport = async (reportId, action) => {
    try {
      await feedApi.resolveReport(reportId, { status: "resolved", action, resolutionNote: "" });
      toast.success("Report resolved");
      reportsQuery.refetch();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to resolve report");
    }
  };

  return (
    <div className="min-h-screen bg-transparent">
      <div className="max-w-[1150px] mx-auto py-4 px-2 sm:px-4 flex justify-center gap-8 items-start">
        {/* Main Feed Column */}
        <div className="flex-1 max-w-[700px] w-full min-w-0">
          <div className="mb-4">
            <h1 className="text-xl font-bold text-slate-900">
              {getGreeting()}, {user?.fullName?.split(' ')[0] || user?.username}! 👋
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">Stay updated with what's happening in your network.</p>
          </div>

        <div className="flex flex-wrap gap-2 mb-5">
          {FILTERS.map((filter) => {
            const Icon = filter.icon;
            const active = activeFilter === filter.key;
            return (
              <button
                key={filter.key}
                onClick={() => setActiveFilter(filter.key)}
                className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full border text-sm font-semibold transition-colors ${
                  active
                    ? "bg-slate-900 text-white border-slate-900 shadow-md"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                }`}
              >
                <Icon className="w-4 h-4" />
                {filter.label}
              </button>
            );
          })}
        </div>

        <CreatePostBox />

        <div className="mt-6 relative">
          <PostList
            scope={activeFilter}
            filters={{
              feedScope: activeFilter
            }}
          />
        </div>

        {isAdmin && (
          <div className="mt-8 bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <div className="flex items-center gap-2 mb-4">
              <ShieldAlert className="w-5 h-5 text-amber-600" />
              <h2 className="text-lg font-extrabold text-slate-900">Feed Moderation Queue</h2>
            </div>
            {reportsQuery.isLoading ? (
              <p className="text-sm text-slate-500">Loading reports...</p>
            ) : (reportsQuery.data?.data?.reports || []).length === 0 ? (
              <p className="text-sm text-slate-500">No pending reports right now.</p>
            ) : (
              <div className="space-y-3">
                {reportsQuery.data.data.reports.map((report) => (
                  <div key={report._id} className="rounded-2xl border border-slate-200 p-4 flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-bold text-slate-900 capitalize">{report.targetType} reported for {report.reason}</p>
                      <p className="text-xs text-slate-500 mt-1">By {report.reporterId?.username || "Unknown"}</p>
                      <p className="text-xs text-slate-500 mt-1">{report.note || "No note provided"}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => resolveReport(report._id, "none")}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
                      >
                        <CheckCircle2 className="w-4 h-4" /> Dismiss
                      </button>
                      <button
                        onClick={() => resolveReport(report._id, "hide")}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-600 text-white text-xs font-bold"
                      >
                        <XCircle className="w-4 h-4" /> Hide
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        </div>

        {/* Right Sidebar (Suggestions) */}
        <div className="hidden lg:block w-[320px] flex-shrink-0 sticky top-6 space-y-6">
          <StudentDashboardWidget />
          
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-slate-900">Suggested Mentors</h2>
              <Link to="/mentors" className="text-xs font-semibold text-primary-600 hover:underline">View all</Link>
            </div>
            <div className="space-y-3">
              {mentorsQuery.isLoading ? (
                [1,2,3].map(i => <div key={i} className="h-12 bg-slate-100 rounded-xl animate-pulse" />)
              ) : mentors.length === 0 ? (
                <p className="text-sm text-slate-400">No mentors found.</p>
              ) : mentors.slice(0,3).map((mentor) => {
                const name = mentor.profile?.fullName || mentor.userId?.username || 'Mentor';
                const avatar = mentor.profile?.avatar;
                const domains = mentor.domains?.slice(0,2).join(', ') || mentor.jobTitle || '';
                return (
                  <div key={mentor._id} className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 font-bold overflow-hidden border border-slate-200 flex-shrink-0">
                      {avatar ? <img src={avatar} alt={name} className="w-full h-full object-cover" /> : name.charAt(0)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900 truncate">{name}</p>
                      <p className="text-[11px] text-slate-500 truncate">{domains}</p>
                    </div>
                    <button className="text-[11px] font-bold text-teal-700 bg-teal-50 px-3 py-1.5 rounded-full hover:bg-teal-100 transition-colors flex-shrink-0">
                      Connect
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-slate-900">Trending Communities</h2>
              <Link to="/communities" className="text-xs font-semibold text-primary-600 hover:underline">View all</Link>
            </div>
            <div className="space-y-3">
              {communitiesQuery.isLoading ? (
                [1,2,3].map(i => <div key={i} className="h-12 bg-slate-100 rounded-xl animate-pulse" />)
              ) : communities.length === 0 ? (
                <p className="text-sm text-slate-400">No communities found.</p>
              ) : communities.slice(0,3).map((c) => (
                <div key={c._id} className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-100 to-blue-100 flex items-center justify-center text-primary-700 font-bold text-lg overflow-hidden flex-shrink-0">
                    {c.avatar ? <img src={c.avatar} className="w-full h-full object-cover" alt={c.name} /> : c.name?.charAt(0)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900 truncate">{c.name}</p>
                    <p className="text-[11px] text-slate-500">{c.memberCount?.toLocaleString() || 0} members</p>
                  </div>
                  <button className="text-[11px] font-bold text-slate-700 bg-slate-100 px-3 py-1.5 rounded-full hover:bg-slate-200 transition-colors flex-shrink-0">
                    + Join
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-slate-900">Upcoming Events</h2>
              <Link to="/events" className="text-xs font-semibold text-primary-600 hover:underline">View all</Link>
            </div>
            <div className="space-y-3">
              {eventsQuery.isLoading ? (
                [1,2].map(i => <div key={i} className="h-16 bg-slate-100 rounded-xl animate-pulse" />)
              ) : upcomingEvents.length === 0 ? (
                <p className="text-sm text-slate-400">No upcoming events.</p>
              ) : upcomingEvents.slice(0,3).map((event) => {
                const date = event.startDate ? new Date(event.startDate) : null;
                return (
                  <div key={event._id} className="flex items-start gap-3">
                    <div className="flex-shrink-0 w-12 text-center bg-primary-50 rounded-xl py-1.5 border border-primary-100">
                      <p className="text-[10px] font-bold text-primary-600 uppercase">{date ? date.toLocaleString('default', {month:'short'}) : '—'}</p>
                      <p className="text-lg font-extrabold text-primary-700 leading-tight">{date ? date.getDate() : '—'}</p>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900 truncate">{event.title}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {date ? date.toLocaleTimeString('en-IN', {hour:'2-digit', minute:'2-digit'}) : ''} • {event.venue || event.location || 'Online'}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

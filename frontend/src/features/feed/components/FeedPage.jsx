import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import CreatePostBox from "./CreatePostBox";
import PostList from "./PostList";
import { Activity, Sparkles, Users, Pin, Megaphone, Bookmark, ShieldAlert, CheckCircle2, XCircle } from "lucide-react";
import { useAuth } from "../../../hooks/useAuth";
import { feedApi } from "../../../api/feedApi";
import toast from "react-hot-toast";
import StudentDashboardWidget from "../../../components/analytics/StudentDashboardWidget";

const FILTERS = [
  { key: "all", label: "All", icon: Activity },
  { key: "recommended", label: "Recommended", icon: Sparkles },
  { key: "connections", label: "Connections", icon: Users },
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
      <div className="max-w-[1000px] mx-auto py-4 px-2 sm:px-4 flex justify-center gap-8 items-start">
        {/* Main Feed Column */}
        <div className="flex-1 max-w-[600px] w-full min-w-0">
          <div className="mb-4">
            <h1 className="text-xl font-bold text-slate-900">Good Evening</h1>
            <p className="text-sm text-slate-500 mt-0.5">What's happening today?</p>
          </div>

        <div className="flex flex-wrap gap-2 mb-5">
          {FILTERS.map((filter) => {
            const Icon = filter.icon;
            const active = activeFilter === filter.key;
            return (
              <button
                key={filter.key}
                onClick={() => setActiveFilter(filter.key)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border text-sm font-semibold transition-colors ${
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
        <div className="hidden lg:block w-[300px] flex-shrink-0 sticky top-6 space-y-6">
          <StudentDashboardWidget />
          
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <h2 className="text-sm font-bold text-slate-900 mb-3">Suggested Mentors</h2>
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-slate-100 flex-shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900 truncate">Mentor Name</p>
                    <p className="text-[11px] text-slate-500 truncate">Senior Software Engineer</p>
                  </div>
                  <button className="text-[11px] font-bold text-teal-700 bg-teal-50 px-3 py-1.5 rounded-full hover:bg-teal-100 transition-colors">Connect</button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <h2 className="text-sm font-bold text-slate-900 mb-3">Trending Communities</h2>
            <div className="space-y-3">
              {[1, 2].map((i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 flex-shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900 truncate">Web Developers Hub</p>
                    <p className="text-[11px] text-slate-500 truncate">1.2k members</p>
                  </div>
                  <button className="text-[11px] font-bold text-slate-700 bg-slate-100 px-3 py-1.5 rounded-full hover:bg-slate-200 transition-colors">Join</button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

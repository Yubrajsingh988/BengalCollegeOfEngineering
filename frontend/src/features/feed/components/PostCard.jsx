import { formatDistanceToNow } from "date-fns";
import PostActions from "./PostActions";
import { MoreHorizontal, FileText, Film, Globe, Lock, Pin, Sparkles, Megaphone, Users, Download } from "lucide-react";
import { useAuth } from "../../../hooks/useAuth";

const badgeForPost = (post) => {
  if (post.isRecommendation) return { label: "Recommended", icon: Sparkles, className: "bg-violet-50 text-violet-700 border-violet-200" };
  if (post.isCommunityPost) return { label: "Community", icon: Users, className: "bg-cyan-50 text-cyan-700 border-cyan-200" };
  if (post.isPinned) return { label: "Pinned", icon: Pin, className: "bg-indigo-50 text-indigo-700 border-indigo-200" };
  if (post.type === "announcement") return { label: "Announcement", icon: Megaphone, className: "bg-amber-50 text-amber-700 border-amber-200" };
  return post.visibility === "connections_only"
    ? { label: "Connections only", icon: Lock, className: "bg-slate-100 text-slate-600 border-slate-200" }
    : { label: "Public", icon: Globe, className: "bg-emerald-50 text-emerald-700 border-emerald-200" };
};

const PostCard = ({ post }) => {
  const { user } = useAuth();
  const badge = badgeForPost(post);
  const BadgeIcon = badge.icon;
  const authorName = post.authorId?.profileId?.fullName || post.authorId?.profile?.fullName || post.authorId?.username || post.author?.username || "Unknown User";
  const role = post.authorId?.role || post.author?.role || "";
  const canShowAdminTools = ["admin", "faculty"].includes(user?.role);
  const isModerated = post.status === "hidden" || post.moderationStatus === "blocked";

  return (
    <article className={`bg-white sm:rounded-2xl border-b sm:border p-4 sm:p-5 mb-2 sm:mb-4 relative ${
      post.isRecommendation ? "border-violet-200 bg-violet-50/10" : post.isCommunityPost ? "border-cyan-100 bg-cyan-50/10" : "border-slate-200"
    }`}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 font-bold text-lg overflow-hidden border border-slate-200">
            {post.authorId?.profileId?.avatar || post.authorId?.avatar || post.author?.avatar ? (
              <img loading="lazy" src={post.authorId?.profileId?.avatar || post.authorId?.avatar || post.author?.avatar} alt={authorName} className="w-full h-full object-cover" />
            ) : (
              authorName.charAt(0).toUpperCase()
            )}
          </div>
          <div className="min-w-0 flex-1 flex flex-col justify-center">
            <div className="flex items-center gap-1.5 flex-wrap leading-tight">
              <p className="font-bold text-slate-900 text-[15px] hover:underline cursor-pointer">{authorName}</p>
              <span className="text-[13px] text-slate-500">• {post.createdAt ? formatDistanceToNow(new Date(post.createdAt)) : "now"}</span>
              <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ml-1 ${badge.className}`}>
                <BadgeIcon className="w-3 h-3" />
                {badge.label}
              </span>
            </div>
            <p className="text-[12px] text-slate-500 truncate mt-0.5">
              {post.authorId?.profileId?.headline || post.authorId?.profile?.headline || post.author?.profile?.headline || post.authorId?.jobTitle || post.author?.jobTitle || (role ? role.charAt(0).toUpperCase() + role.slice(1) : "BCET Connect Member")}
            </p>
          </div>
        </div>
        <button aria-label="More options" className="p-2 text-slate-500 hover:bg-slate-100 rounded-full transition-colors flex-shrink-0">
          <MoreHorizontal className="w-5 h-5" />
        </button>
      </div>

      {post.isRecommendation && (
        <div className="mb-4 rounded-2xl border border-violet-200 bg-white p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-black uppercase tracking-widest text-violet-600">Suggested Job</p>
              <h2 className="font-extrabold text-slate-900 text-lg mt-1">{post.job?.title}</h2>
              <p className="text-sm text-slate-600">{post.job?.company} {post.job?.location ? `• ${post.job.location}` : ""}</p>
            </div>
            <div className="text-right">
              <div className="text-xs font-bold text-violet-700 bg-violet-50 px-3 py-1.5 rounded-full inline-flex">
                {post.matchLabel || "Recommended"}
              </div>
              <p className="text-[11px] text-slate-500 mt-2 font-semibold">{post.matchScore ? `${post.matchScore}% match` : ""}</p>
            </div>
          </div>
        </div>
      )}

      {post.isCommunityPost && post.community && (
        <div className="mb-3 rounded-2xl border border-cyan-100 bg-cyan-50/40 p-3">
          <p className="text-xs font-black uppercase tracking-widest text-cyan-700">{post.community.name}</p>
          <p className="text-[12px] text-cyan-700/80 mt-1 font-semibold">Community post</p>
        </div>
      )}

      {isModerated && (
        <div className="mb-3 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-amber-900">
          <p className="text-xs font-black uppercase tracking-widest">Hidden content</p>
          <p className="text-sm font-medium mt-1">This post is currently not visible to most users.</p>
        </div>
      )}

      {post.content && (
        <p className="text-slate-900 text-[14px] sm:text-[15px] leading-normal whitespace-pre-wrap mb-3 mt-1 font-normal break-words">
          {post.content}
        </p>
      )}

      {post.attachments?.length > 0 && (
        <div className={`grid gap-2 mb-4 ${
          post.attachments.length === 1 ? "grid-cols-1" :
          post.attachments.length === 2 ? "grid-cols-2" :
          post.attachments.length >= 3 ? "grid-cols-2" : ""
        }`}>
          {post.attachments.map((a, idx) => (
            <div key={a.publicId || idx} className={`relative rounded-xl overflow-hidden bg-slate-50 border border-slate-100 ${
              post.attachments.length === 3 && idx === 0 ? "col-span-2" : ""
            }`}>
              {a.type === "image" ? (
                <img loading="lazy"
                  src={a.url}
                  alt="Post attachment"
                  className="w-full h-auto max-h-[500px] object-cover cursor-pointer hover:opacity-95 transition-opacity"
                />
              ) : (
                <div className="p-3 flex items-center gap-3 cursor-pointer bg-slate-50 border border-slate-100 rounded-xl hover:bg-slate-100 transition-colors">
                  <div className="w-10 h-10 rounded-xl bg-red-500 flex items-center justify-center text-white flex-shrink-0 shadow-sm">
                    {a.type === "video" ? <Film className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-bold text-slate-900 truncate">{a.originalName || "Attachment"}</p>
                    {a.size && <p className="text-[11px] text-slate-500 font-medium">PDF • {(a.size / 1024 / 1024).toFixed(2)} MB</p>}
                  </div>
                  <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 flex-shrink-0">
                    <Download className="w-4 h-4" />
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {post.tags?.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-4">
          {post.tags.map((tag) => (
            <span key={tag} className="text-[11px] font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full">
              #{tag}
            </span>
          ))}
        </div>
      )}

      <PostActions post={post} />
    </article>
  );
};

export default PostCard;

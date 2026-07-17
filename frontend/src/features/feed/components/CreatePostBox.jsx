import { useState, useRef, useEffect } from "react";
import { useCreatePost } from "../hooks/useCreatePost";
import AttachmentUploader from "./AttachmentUploader";
import { Send, Image as ImageIcon, Globe, Lock, Megaphone, Sparkles, ChevronDown, Camera, BarChart2, Calendar as CalendarIcon, Briefcase, FileText } from "lucide-react";
import { useAuth } from "../../../hooks/useAuth";

const POST_TYPES = [
  { value: "text", label: "Text" },
  { value: "image", label: "Image" },
  { value: "document", label: "Document" },
  { value: "achievement", label: "Achievement" },
  { value: "resource", label: "Resource" },
  { value: "project_showcase", label: "Project Showcase" }
];

const CreatePostBox = () => {
  const { user } = useAuth();
  const [content, setContent] = useState("");
  const [attachments, setAttachments] = useState([]);
  const [visibility, setVisibility] = useState("public");
  const [type, setType] = useState("text");
  const { mutate: createPost, isPending } = useCreatePost();
  const textareaRef = useRef(null);

  const canCreateAnnouncement = ["faculty", "admin"].includes(user?.role);
  const showAnnouncement = canCreateAnnouncement;

  const handleSubmit = () => {
    if (!content.trim() && attachments.length === 0) {
      alert("Post must have content or an attachment");
      return;
    }
    createPost(
      {
        type,
        content,
        attachments,
        tags: [],
        mentions: [],
        visibility
      },
      {
        onSuccess: () => {
          setContent("");
          setAttachments([]);
          setVisibility("public");
          setType("text");
          if (textareaRef.current) textareaRef.current.style.height = "auto";
        },
        onError: (err) => alert(err?.response?.data?.message || err.message || "Failed to post")
      }
    );
  };

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [content]);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-6 transition-all hover:border-slate-300">
      <div className="flex gap-3 items-center mb-3">
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-teal-600 to-sky-600 flex items-center justify-center text-white font-bold flex-shrink-0">
          {user?.fullName?.charAt(0).toUpperCase() || "U"}
        </div>
        <div className="flex-1 min-w-0 bg-slate-50 rounded-full border border-slate-200 px-4 py-2.5 flex items-center gap-2 focus-within:border-slate-300 focus-within:bg-white transition-colors">
          <textarea
            ref={textareaRef}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            maxLength={3000}
            rows={1}
            className="w-full bg-transparent resize-none border-none focus:ring-0 p-0 text-slate-800 placeholder:text-slate-500 text-sm outline-none overflow-hidden"
            placeholder={`What's on your mind, ${user?.fullName?.split(' ')[0] || 'there'}?`}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 sm:gap-3 px-1 mb-3 pb-1 border-b border-slate-100">
        <label htmlFor="file-upload" className="cursor-pointer flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200 text-sm text-slate-600 hover:bg-slate-50 transition-colors font-medium shadow-sm">
          <Camera className="w-4 h-4 text-slate-500" /> Photo
        </label>
        <button type="button" onClick={() => setType('text')} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200 text-sm text-slate-600 hover:bg-slate-50 transition-colors font-medium shadow-sm">
          <BarChart2 className="w-4 h-4 text-slate-500" /> Poll
        </button>
        <button type="button" onClick={() => {}} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200 text-sm text-slate-600 hover:bg-slate-50 transition-colors font-medium shadow-sm">
          <CalendarIcon className="w-4 h-4 text-slate-500" /> Event
        </button>
        <button type="button" onClick={() => setType('resource')} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200 text-sm text-slate-600 hover:bg-slate-50 transition-colors font-medium shadow-sm">
          <Briefcase className="w-4 h-4 text-slate-500" /> Job
        </button>
        <button type="button" onClick={() => setType('document')} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200 text-sm text-slate-600 hover:bg-slate-50 transition-colors font-medium shadow-sm">
          <FileText className="w-4 h-4 text-slate-500" /> Article
        </button>
      </div>
      
      {attachments.length > 0 && (
        <div className="pl-[52px] mb-3">
          <AttachmentUploader attachments={attachments} setAttachments={setAttachments} />
        </div>
      )}

      {(content.trim().length > 0 || attachments.length > 0) && (
        <div className="flex items-center justify-between pl-[52px] pt-2 border-t border-slate-100 mt-2 animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center gap-2">
            <div className="relative">
              <select
                value={type}
                onChange={(e) => {
                  const nextType = e.target.value;
                  setType(!canCreateAnnouncement && nextType === "announcement" ? "text" : nextType);
                }}
                className="appearance-none bg-slate-50 border border-slate-200 rounded-lg pl-2 pr-6 py-1 text-[11px] font-semibold text-slate-600 focus:outline-none"
              >
                {POST_TYPES.map((item) => (
                  <option key={item.value} value={item.value}>{item.label}</option>
                ))}
                {showAnnouncement && <option value="announcement">Announcement</option>}
              </select>
              <ChevronDown className="w-3 h-3 text-slate-500 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
            
            <button
              type="button"
              onClick={() => setVisibility(visibility === "public" ? "connections_only" : "public")}
              className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-[11px] font-semibold bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100 transition-colors"
            >
              {visibility === "public" ? <Globe className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
              {visibility === "public" ? "Public" : "Connections"}
            </button>
          </div>

          <button
            onClick={handleSubmit}
            disabled={isPending || (!content.trim() && attachments.length === 0)}
            className="rounded-full px-4 py-1.5 flex items-center gap-1.5 text-[13px] font-bold bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50 transition-colors"
          >
            {isPending ? "Posting..." : "Post"}
            {!isPending && <Send className="w-3.5 h-3.5" />}
          </button>
        </div>
      )}
    </div>
  );
};

export default CreatePostBox;

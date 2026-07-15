import { Bookmark } from "lucide-react";
import { useBookmarkResource } from "../../hooks/useResourceEngagement";
import { useState, useEffect } from "react";

export const BookmarkButton = ({ resourceId, initialStatus = false }) => {
  const { mutate: toggleBookmark, isPending } = useBookmarkResource();
  const [isBookmarked, setIsBookmarked] = useState(initialStatus);

  useEffect(() => {
    setIsBookmarked(initialStatus);
  }, [initialStatus]);

  const handleToggle = () => {
    // Optimistic UI update
    setIsBookmarked(!isBookmarked);
    toggleBookmark(resourceId, {
      onError: () => {
        // Revert on error
        setIsBookmarked(isBookmarked);
      }
    });
  };

  return (
    <button
      onClick={handleToggle}
      disabled={isPending}
      className={`p-2.5 rounded-lg border transition-all flex items-center justify-center ${
        isBookmarked 
          ? "bg-indigo-50 border-indigo-500/50 text-indigo-700" 
          : "bg-slate-50 border-slate-200 text-slate-500 hover:text-slate-900 hover:border-white/30"
      }`}
      aria-label={isBookmarked ? "Remove Bookmark" : "Add Bookmark"} title={isBookmarked ? "Remove Bookmark" : "Add Bookmark"}
    >
      <Bookmark size={20} fill={isBookmarked ? "currentColor" : "none"} />
    </button>
  );
};

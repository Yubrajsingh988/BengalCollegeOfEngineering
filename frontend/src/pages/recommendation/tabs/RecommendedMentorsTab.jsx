import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getRecommendedMentors } from '../../../api/recommendation.api';
import MentorMatchCard from '../components/MentorMatchCard';
import RecommendationFilters from '../components/RecommendationFilters';
import Pagination from '../../../components/ui/Pagination';

export default function RecommendedMentorsTab({ passMetaToParent }) {
  const [page, setPage] = useState(1);
  const [minScore, setMinScore] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  const { data, isPending, isRefetching, refetch } = useQuery({
    queryKey: ['recommended-mentors', { page, minScore, refreshKey }],
    queryFn: () => getRecommendedMentors({ page, limit: 12, minScore })
  });

  useEffect(() => {
    if (data?.meta && passMetaToParent) {
      passMetaToParent(data.meta);
    }
  }, [data, passMetaToParent]);

  const handleRefresh = () => {
    setRefreshKey(prev => prev + 1);
  };

  const mentors = data?.data?.mentors || [];
  const meta = data?.meta || {};
  const pagination = meta.pagination || { page: 1, totalPages: 1 };

  return (
    <div className="space-y-6 animate-fade-in">
      <RecommendationFilters 
        minScore={minScore} 
        setMinScore={setMinScore} 
        isRefetching={isRefetching} 
        onRefresh={handleRefresh} 
        type="mentor" 
      />

      <div className="flex items-center justify-between mb-2">
        <h2 className="text-xl font-bold text-slate-900">Recommended Mentors</h2>
        <span className="text-sm font-medium text-slate-500">{pagination.total || mentors.length} experts</span>
      </div>

      {isPending ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm animate-pulse h-64" />
          ))}
        </div>
      ) : mentors.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
          <p className="text-slate-500 font-medium">No mentors found matching these filters.</p>
          <button onClick={() => setMinScore('')} className="mt-4 text-indigo-600 font-bold hover:underline">Clear Filters</button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {mentors.map((item, idx) => (
              <MentorMatchCard key={item.mentor?._id || item._id} item={item} index={idx} />
            ))}
          </div>
          
          <Pagination 
            currentPage={pagination.page} 
            totalPages={pagination.totalPages} 
            onPageChange={setPage} 
            hasNextPage={pagination.page < pagination.totalPages} 
            hasPrevPage={pagination.page > 1} 
          />
        </>
      )}
    </div>
  );
}

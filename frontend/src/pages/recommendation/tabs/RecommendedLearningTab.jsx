import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getRecommendedLearning } from '../../../api/recommendation.api';
import LearningMatchCard from '../components/LearningMatchCard';
import RecommendationFilters from '../components/RecommendationFilters';
import Pagination from '../../../components/ui/Pagination';

export default function RecommendedLearningTab({ passMetaToParent }) {
  const [page, setPage] = useState(1);
  const [minScore, setMinScore] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  const { data, isPending, isRefetching, refetch } = useQuery({
    queryKey: ['recommended-learning', { page, minScore, refreshKey }],
    queryFn: () => getRecommendedLearning({ page, limit: 12, minScore })
  });

  useEffect(() => {
    if (data?.meta && passMetaToParent) {
      passMetaToParent(data.meta);
    }
  }, [data, passMetaToParent]);

  const handleRefresh = () => {
    setRefreshKey(prev => prev + 1);
  };

  const learning = data?.data?.resources || [];
  const meta = data?.meta || {};
  const pagination = meta.pagination || { page: 1, totalPages: 1 };

  return (
    <div className="space-y-6 animate-fade-in">
      <RecommendationFilters 
        minScore={minScore} 
        setMinScore={setMinScore} 
        isRefetching={isRefetching} 
        onRefresh={handleRefresh} 
        type="learning" 
      />

      <div className="flex items-center justify-between mb-2">
        <h2 className="text-xl font-bold text-slate-900">Recommended Learning</h2>
        <span className="text-sm font-medium text-slate-500">{pagination.total || learning.length} resources</span>
      </div>

      {isPending ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm animate-pulse h-64" />
          ))}
        </div>
      ) : learning.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
          <p className="text-slate-500 font-medium">No learning resources found matching these filters.</p>
          <button onClick={() => setMinScore('')} className="mt-4 text-indigo-600 font-bold hover:underline">Clear Filters</button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {learning.map((item, idx) => (
              <LearningMatchCard key={item.resource?._id || item._id} item={item} index={idx} />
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

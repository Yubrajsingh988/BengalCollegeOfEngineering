import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getRecommendedJobs } from '../../../api/recommendation.api';
import JobMatchCard from '../components/JobMatchCard';
import RecommendationFilters from '../components/RecommendationFilters';
import Pagination from '../../../components/ui/Pagination';

export default function RecommendedJobsTab({ passMetaToParent, onApplyClick }) {
  const [page, setPage] = useState(1);
  const [minScore, setMinScore] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  const { data, isPending, isRefetching, refetch } = useQuery({
    queryKey: ['recommended-jobs', { page, minScore, refreshKey }],
    queryFn: () => getRecommendedJobs({ page, limit: 10, minScore, refresh: refreshKey > 0 })
  });

  useEffect(() => {
    if (data?.meta && passMetaToParent) {
      passMetaToParent(data.meta, data.data?.jobs || []);
    }
  }, [data, passMetaToParent]);

  const handleRefresh = () => {
    setRefreshKey(prev => prev + 1);
  };

  const jobs = data?.data?.jobs || [];
  const meta = data?.meta || {};
  const pagination = meta.pagination || { page: 1, totalPages: 1 };

  return (
    <div className="space-y-6 animate-fade-in">
      <RecommendationFilters 
        minScore={minScore} 
        setMinScore={setMinScore} 
        isRefetching={isRefetching} 
        onRefresh={handleRefresh} 
        type="job" 
      />

      <div className="flex items-center justify-between mb-2">
        <h2 className="text-xl font-bold text-slate-900">Recommended Jobs</h2>
        <span className="text-sm font-medium text-slate-500">{pagination.total || jobs.length} opportunities</span>
      </div>

      {isPending ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm animate-pulse h-64" />
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
          <p className="text-slate-500 font-medium">No jobs found matching these filters.</p>
          <button onClick={() => setMinScore('')} className="mt-4 text-indigo-600 font-bold hover:underline">Clear Filters</button>
        </div>
      ) : (
        <>
          <div className="space-y-4">
            {jobs.map((item, idx) => (
              <JobMatchCard key={item.job?._id || item._id} item={item} index={idx} onApplyClick={onApplyClick} />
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

import { RefreshCw, Filter } from 'lucide-react';

export default function RecommendationFilters({ 
  minScore, 
  setMinScore, 
  isRefetching, 
  onRefresh, 
  type = 'job' 
}) {
  const scoreOptions = type === 'mentor' 
    ? [ { label: 'All Matches', value: '' }, { label: '45+', value: '45' }, { label: '65+', value: '65' }, { label: '80+', value: '80' } ]
    : type === 'learning'
    ? [ { label: 'All Matches', value: '' }, { label: '40+', value: '40' }, { label: '60+', value: '60' }, { label: '75+', value: '75' } ]
    : [ { label: 'All Matches', value: '' }, { label: '50+', value: '50' }, { label: '70+', value: '70' }, { label: '85+', value: '85' } ];

  return (
    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm mb-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 w-full sm:w-auto">
        <div className="w-8 h-8 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center shrink-0">
          <Filter className="w-4 h-4 text-slate-500" />
        </div>
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          {scoreOptions.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setMinScore(opt.value)}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors border ${
                (minScore || '') === opt.value
                  ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <button
        onClick={onRefresh}
        disabled={isRefetching}
        className="flex items-center justify-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-sm font-semibold transition-colors disabled:opacity-50 w-full sm:w-auto mt-2 sm:mt-0"
      >
        <RefreshCw className={`w-4 h-4 ${isRefetching ? 'animate-spin' : ''}`} />
        Refresh
      </button>
    </div>
  );
}

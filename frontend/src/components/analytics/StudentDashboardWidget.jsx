import React from 'react';
import { Link } from 'react-router-dom';
import { useCareerScore } from '../../hooks/useCareerScore';
import { formatDistanceToNow } from 'date-fns';
import { ChevronRight } from 'lucide-react';

const StudentDashboardWidget = () => {
  const { data, isLoading, isError } = useCareerScore();

  if (isLoading) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 flex flex-col items-center justify-center space-y-4 animate-pulse">
        <div className="w-24 h-24 rounded-full bg-gray-200"></div>
        <div className="h-4 bg-gray-200 rounded w-1/2"></div>
        <div className="h-3 bg-gray-200 rounded w-1/3"></div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 text-center text-red-500">
        Failed to load Career Score.
      </div>
    );
  }

  const { careerScore, stats, lastComputedAt } = data || {};
  const isPending = !stats;

  // SVG Circle calculation
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = isPending ? circumference : circumference - (careerScore / 100) * circumference;
  
  // Color logic
  const getScoreColor = (score) => {
    if (score >= 75) return 'text-green-500';
    if (score >= 50) return 'text-amber-500';
    return 'text-red-500';
  };
  
  const getStrokeColor = (score) => {
    if (score >= 75) return 'stroke-green-500';
    if (score >= 50) return 'stroke-amber-500';
    return 'stroke-red-500';
  };

  return (
    <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 flex flex-col relative overflow-hidden group hover:shadow-md transition-shadow">
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 to-indigo-500"></div>
      
      <div className="flex justify-between items-start mb-4">
        <h3 className="text-lg font-semibold text-gray-800">Career Score</h3>
      </div>
      
      <div className="flex flex-col items-center justify-center flex-grow">
        {/* Radial Progress */}
        <div className="relative flex items-center justify-center mb-4">
          <svg className="w-24 h-24 transform -rotate-90">
            <circle
              className="text-gray-100 stroke-current"
              strokeWidth="8"
              cx="48"
              cy="48"
              r={radius}
              fill="transparent"
            />
            {!isPending && (
              <circle
                className={`${getStrokeColor(careerScore)} transition-all duration-1000 ease-out`}
                strokeWidth="8"
                strokeLinecap="round"
                cx="48"
                cy="48"
                r={radius}
                fill="transparent"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
              />
            )}
          </svg>
          <div className="absolute flex flex-col items-center justify-center text-center">
            {isPending ? (
              <span className="text-gray-400 font-medium text-sm">N/A</span>
            ) : (
              <span className={`text-3xl font-bold ${getScoreColor(careerScore)}`}>
                {Math.round(careerScore)}
              </span>
            )}
          </div>
        </div>

        {/* Message */}
        {isPending ? (
          <p className="text-sm text-gray-500 text-center px-4 mb-2">
            Tumhara Career Score kal subah tak ready ho jayega — pehle profile complete karo.
          </p>
        ) : (
          <p className="text-xs text-gray-400 mb-2">
            Updated {lastComputedAt ? formatDistanceToNow(new Date(lastComputedAt), { addSuffix: true }) : 'recently'}
          </p>
        )}
      </div>

      <div className="mt-auto pt-4 border-t border-gray-50">
        <Link 
          to="/analytics" 
          className="flex items-center justify-center text-sm font-medium text-indigo-600 hover:text-indigo-800 group-hover:translate-x-1 transition-transform"
        >
          View detailed breakdown
          <ChevronRight className="w-4 h-4 ml-1" />
        </Link>
      </div>
    </div>
  );
};

export default StudentDashboardWidget;

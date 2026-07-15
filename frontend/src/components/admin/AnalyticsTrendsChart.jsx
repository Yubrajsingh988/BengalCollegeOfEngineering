import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getAdminTrends } from '../../api/analytics.api';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Filler,
  Legend,
} from 'chart.js';
import { Line } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Filler,
  Legend
);

const AnalyticsTrendsChart = () => {
  const [days, setDays] = useState(30);
  const [moduleFilter, setModuleFilter] = useState('all');

  const { data: response, isLoading, isError } = useQuery({
    queryKey: ['adminTrends', days, moduleFilter],
    queryFn: () => getAdminTrends(days, moduleFilter),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // response is already the { days, module, points } object returned by getAdminTrends
  const trendsData = response?.points || [];

  const chartData = useMemo(() => {
    // Group by day for the chart
    const dayMap = {};
    
    // Also track module totals to find the most active module
    const moduleTotals = {};

    trendsData.forEach(point => {
      const dateStr = new Date(point.day).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      
      if (!dayMap[dateStr]) {
        dayMap[dateStr] = 0;
      }
      dayMap[dateStr] += point.count;

      if (point.module !== 'all') { // Skip tracking 'all' as a specific active module if backend returns it
        moduleTotals[point.module] = (moduleTotals[point.module] || 0) + point.count;
      }
    });

    const labels = Object.keys(dayMap).sort((a, b) => new Date(a) - new Date(b));
    const dataPoints = labels.map(label => dayMap[label]);

    let mostActiveModule = 'None';
    let maxCount = 0;
    Object.entries(moduleTotals).forEach(([mod, count]) => {
      if (count > maxCount) {
        maxCount = count;
        mostActiveModule = mod;
      }
    });

    return {
      labels,
      dataPoints,
      mostActiveModule: maxCount > 0 ? `${mostActiveModule.charAt(0).toUpperCase() + mostActiveModule.slice(1)} (${maxCount} events)` : 'N/A'
    };
  }, [trendsData]);

  const chartConfig = {
    labels: chartData.labels,
    datasets: [
      {
        fill: true,
        label: 'Events Count',
        data: chartData.dataPoints,
        borderColor: 'rgb(99, 102, 241)', // indigo-500
        backgroundColor: 'rgba(99, 102, 241, 0.1)',
        tension: 0.4,
        pointBackgroundColor: 'rgb(99, 102, 241)',
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        mode: 'index',
        intersect: false,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: {
          color: '#f3f4f6', // gray-100
        }
      },
      x: {
        grid: {
          display: false,
        }
      }
    },
    interaction: {
      mode: 'nearest',
      axis: 'x',
      intersect: false
    }
  };

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-800">Platform Activity Trends</h2>
          <p className="text-sm text-gray-500 mt-1">
            Most active module: <span className="font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">{chartData.mostActiveModule}</span>
          </p>
        </div>
        
        <div className="flex flex-wrap gap-3">
          <select 
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm font-medium text-gray-700 bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">All Modules</option>
            <option value="jobs">Jobs</option>
            <option value="learning">Learning</option>
            <option value="mentorship">Mentorship</option>
            <option value="feed">Feed</option>
            <option value="events">Events</option>
          </select>

          <div className="flex bg-gray-100 rounded-lg p-1">
            {[7, 30, 90].map(d => (
              <button
                key={d}
                onClick={() => setDays(d)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                  days === d 
                    ? 'bg-white text-indigo-700 shadow-sm' 
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {d}D
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="relative h-72 w-full">
        {isLoading ? (
          <div className="absolute inset-0 flex items-center justify-center bg-white/80 z-10">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
          </div>
        ) : isError ? (
          <div className="absolute inset-0 flex items-center justify-center bg-white/80 z-10">
            <p className="text-red-500 text-sm">Failed to load chart data.</p>
          </div>
        ) : chartData.dataPoints.length === 0 ? (
          <div className="absolute inset-0 flex items-center justify-center bg-white/80 z-10">
            <p className="text-gray-500 text-sm">No activity recorded for this period.</p>
          </div>
        ) : null}
        
        <Line options={options} data={chartConfig} />
      </div>
    </div>
  );
};

export default AnalyticsTrendsChart;

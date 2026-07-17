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
    staleTime: 5 * 60 * 1000,
  });

  const trendsData = response?.points || [];

  const chartData = useMemo(() => {
    const dayMap = {};
    const moduleTotals = {};

    trendsData.forEach(point => {
      const dateStr = new Date(point.day).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      
      if (!dayMap[dateStr]) {
        dayMap[dateStr] = 0;
      }
      dayMap[dateStr] += point.count;

      if (point.module !== 'all') {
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
        borderColor: '#4f46e5', // indigo-600
        backgroundColor: 'rgba(79, 70, 229, 0.1)',
        tension: 0.4,
        pointBackgroundColor: '#4f46e5',
        pointBorderColor: '#ffffff',
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        mode: 'index',
        intersect: false,
        backgroundColor: '#ffffff',
        titleColor: '#5f728c',
        bodyColor: '#102033',
        borderColor: '#dbe3ef',
        borderWidth: 1,
        padding: 12,
        boxPadding: 4,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: {
          color: '#f1f5f9',
          drawBorder: false,
        },
        ticks: {
          color: '#5f728c',
          font: { size: 12, family: "'Manrope', sans-serif" },
          maxTicksLimit: 6,
        }
      },
      x: {
        grid: {
          display: false,
          drawBorder: false,
        },
        ticks: {
          color: '#5f728c',
          font: { size: 12, family: "'Manrope', sans-serif" },
          maxTicksLimit: 8,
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
    <div className="w-full h-full flex flex-col bg-transparent">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
        <div>
          <p className="text-sm text-[#5f728c] font-medium">
            Most active module: <span className="font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded ml-1">{chartData.mostActiveModule}</span>
          </p>
        </div>
        
        <div className="flex flex-wrap gap-3">
          <select 
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
            className="border border-slate-200 rounded-xl px-3 py-1.5 text-sm font-semibold text-[#102033] bg-white focus:outline-none focus:border-indigo-500 shadow-sm"
          >
            <option value="all">All Modules</option>
            <option value="jobs">Jobs</option>
            <option value="learning">Learning</option>
            <option value="mentorship">Mentorship</option>
            <option value="feed">Feed</option>
            <option value="events">Events</option>
          </select>

          <div className="flex bg-slate-100 border border-slate-200 rounded-xl p-1">
            {[7, 30, 90].map(d => (
              <button
                key={d}
                onClick={() => setDays(d)}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                  days === d 
                    ? 'bg-white text-indigo-700 shadow-sm border border-slate-200/50' 
                    : 'text-[#5f728c] hover:text-[#102033]'
                }`}
              >
                {d}D
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="relative h-72 w-full flex-1">
        {isLoading ? (
          <div className="absolute inset-0 flex items-center justify-center bg-white/50 backdrop-blur-sm z-10 rounded-xl">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
          </div>
        ) : isError ? (
          <div className="absolute inset-0 flex items-center justify-center bg-white/50 backdrop-blur-sm z-10 rounded-xl">
            <p className="text-red-500 font-medium text-sm">Failed to load chart data.</p>
          </div>
        ) : chartData.dataPoints.length === 0 ? (
          <div className="absolute inset-0 flex items-center justify-center bg-white/50 backdrop-blur-sm z-10 rounded-xl">
            <p className="text-[#5f728c] font-medium text-sm">No activity recorded for this period.</p>
          </div>
        ) : null}
        
        <Line options={options} data={chartConfig} />
      </div>
    </div>
  );
};

export default AnalyticsTrendsChart;


import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { Users, LayoutDashboard, Target } from 'lucide-react';
import ReviewMetricCard from './ReviewMetricCard';

const OverallSystemReview = ({ onDataLoad }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSystemReview = async () => {
      try {
        const response = await api.get('/hod/system-review');
        if (response.success) {
          setData(response.data);
          if (onDataLoad) onDataLoad(response.data);
        }
      } catch (err) {
        console.error('Failed to fetch system review data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchSystemReview();
  }, []);

  if (loading || !data) {
    return (
      <div className="bg-white border border-gray-200 rounded-2xl p-8 mb-8 animate-pulse flex space-x-6">
        <div className="flex-1 h-32 bg-slate-100 rounded-xl"></div>
        <div className="flex-1 h-32 bg-slate-100 rounded-xl"></div>
        <div className="flex-1 h-32 bg-slate-100 rounded-xl"></div>
      </div>
    );
  }

  const { facultyUtilization, roomEfficiency, preferenceMatch } = data;

  // Format details for Faculty Utilization
  const facultyDetails = [
    ...facultyUtilization.topLoaded.map(f => `Most Loaded: ${f.name} (${f.duty_count} duties)`),
    ...facultyUtilization.leastLoaded.map(f => `Least Loaded: ${f.name} (${f.duty_count} duties)`)
  ];

  return (
    <div className="mb-8">
      <div className="mb-4">
        <h3 className="text-lg font-bold text-slate-800">Overall System Health</h3>
        <p className="text-sm text-slate-500">Hover over each card to review potential bottlenecks or fairness issues before approving the schedule.</p>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <ReviewMetricCard
          title="Total Assigned Faculty"
          metric={facultyUtilization.totalAssigned}
          icon={Users}
          colorClass="text-blue-600"
          iconBgClass="bg-blue-50"
          detailsTitle="Workload Extremes"
          detailsList={facultyDetails}
        />

        <ReviewMetricCard
          title="Room Efficiency"
          metric={`${roomEfficiency.percentage}%`}
          icon={LayoutDashboard}
          colorClass="text-emerald-600"
          iconBgClass="bg-emerald-50"
          detailsTitle="Overbooked Rooms (>90%)"
          detailsList={roomEfficiency.overbookedRooms}
        />

        <ReviewMetricCard
          title="Preference Match Rate"
          metric={`${preferenceMatch.matchRate}%`}
          icon={Target}
          colorClass="text-amber-600"
          iconBgClass="bg-amber-50"
          detailsTitle="Mismatched Faculty"
          detailsList={preferenceMatch.mismatches}
        />
      </div>
    </div>
  );
};

export default OverallSystemReview;

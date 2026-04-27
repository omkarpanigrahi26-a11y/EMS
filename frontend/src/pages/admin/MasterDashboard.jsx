import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { Users, FileText, AlertTriangle, ShieldAlert } from 'lucide-react';
import { toast } from 'react-toastify';
import InteractiveSummaryCard from '../../components/admin/InteractiveSummaryCard';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

const MasterDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const response = await api.get('/admin/summary-dashboard');
        if (response.success) {
          setData(response);
        } else {
          toast.error(response.message || 'Failed to load summary data');
        }
      } catch (err) {
        toast.error('Failed to load global overview');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchSummary();
  }, []);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
      </div>
    );
  }

  if (!data) return null;

  const { summary, timeline } = data;

  // Format timeline data for Recharts
  // Group by date to show number of exams per day
  const timelineData = timeline.reduce((acc, exam) => {
    const date = new Date(exam.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    const existing = acc.find(item => item.date === date);
    if (existing) {
      existing.exams += 1;
    } else {
      acc.push({ date, exams: 1 });
    }
    return acc;
  }, []);

  return (
    <div className="space-y-8 bg-gray-50 min-h-screen pb-8">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Super Admin Master Summary</h1>
          <p className="text-slate-500 mt-1">High-level insights and interactive data aggregation</p>
        </div>
      </div>

      {/* Interactive Summary Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <InteractiveSummaryCard
          title="Total Users"
          total={summary.users.total}
          icon={Users}
          colorClass="bg-blue-50 text-blue-600"
          iconClass="text-blue-600"
          details={summary.users.details}
          detailRenderer={(user) => `${user.name} (${user.role})`}
        />
        
        <InteractiveSummaryCard
          title="Exams Status"
          total={summary.exams.total}
          icon={FileText}
          colorClass="bg-emerald-50 text-emerald-600"
          iconClass="text-emerald-600"
          details={summary.exams.details}
          detailRenderer={(exam) => `${exam.subject_id} - ${new Date(exam.date).toLocaleDateString()}`}
        />

        <InteractiveSummaryCard
          title="Exceptions"
          total={summary.exceptions.total}
          icon={AlertTriangle}
          colorClass="bg-amber-50 text-amber-600"
          iconClass="text-amber-600"
          details={summary.exceptions.details}
          detailRenderer={(exception) => `Student: ${exception.student_id}`}
        />

        <InteractiveSummaryCard
          title="System Overrides"
          total={summary.overrides.total}
          icon={ShieldAlert}
          colorClass="bg-purple-50 text-purple-600"
          iconClass="text-purple-600"
          details={summary.overrides.details}
          detailRenderer={(override) => `${override.action} by ${override.userId}`}
        />
      </div>

      {/* Timeline Chart */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-200">
          <h2 className="text-lg font-semibold text-slate-800">Timeline of Upcoming Exams</h2>
          <p className="text-sm text-slate-500">Number of scheduled exams grouped by date</p>
        </div>
        <div className="p-6 h-80">
          {timelineData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={timelineData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#64748b' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b' }} allowDecimals={false} />
                <Tooltip 
                  cursor={{ fill: '#f1f5f9' }} 
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
                <Bar dataKey="exams" fill="#10b981" radius={[4, 4, 0, 0]} barSize={40} name="Exams" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center text-slate-500">
              No upcoming exams scheduled.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MasterDashboard;

import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { 
  Users, 
  Calendar, 
  CheckCircle,
  TrendingUp,
  Clock,
  Briefcase,
  Download,
  Building
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

const DeanDashboard = () => {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const res = await api.get('/hod/dean-summary');
        if (res.success) setSummary(res.summary);
      } catch (err) {
        console.error('Failed to fetch Dean summary', err);
      } finally {
        setLoading(false);
      }
    };
    fetchSummary();
  }, []);

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(20);
    doc.text('Command Center Summary Report', 14, 22);
    
    doc.setFontSize(12);
    doc.text(`Total Exams: ${summary?.totalExams}`, 14, 32);
    doc.text(`Completed Exams: ${summary?.completedExams}`, 14, 40);
    doc.text(`Pending Exams: ${summary?.pendingExams}`, 14, 48);
    doc.text(`Room Occupancy Efficiency: ${summary?.roomOccupancyEfficiency}%`, 14, 56);
    
    if (summary?.workloadDistribution) {
      doc.autoTable({
        startY: 65,
        head: [['Workload Category', 'Faculty Count']],
        body: summary.workloadDistribution.map(item => [item.name, item.value]),
      });
    }

    doc.save('Dean_Summary_Report.pdf');
  };

  if (loading) return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-emerald-500"></div>
    </div>
  );

  const examProgressData = [
    { name: 'Completed', value: summary?.completedExams || 0, color: '#10b981' }, // emerald-500
    { name: 'Pending', value: summary?.pendingExams || 0, color: '#f59e0b' } // amber-500
  ];

  const workloadColors = {
    'Overworked': '#ef4444', // red-500
    'Optimal': '#10b981', // emerald-500
    'Underutilized': '#3b82f6' // blue-500
  };

  const workloadData = summary?.workloadDistribution?.map(w => ({
    ...w,
    color: workloadColors[w.name]
  })) || [];

  return (
    <div className="min-h-screen bg-slate-50 p-6 lg:p-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 tracking-tight flex items-center gap-3">
            Command Center
          </h1>
          <p className="text-slate-500 mt-1">High-level Analytics & System Summarization</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 px-4 py-2 bg-white rounded-lg border border-slate-200 shadow-sm">
            <Clock className="text-emerald-600" size={18} />
            <span className="text-slate-700 text-sm font-medium">Live Feed</span>
          </div>
          <button 
            onClick={exportPDF}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors font-medium shadow-sm"
          >
            <Download size={18} />
            Export Summary
          </button>
        </div>
      </div>

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Total Exams" 
          value={summary?.totalExams} 
          icon={Calendar} 
          color="emerald"
        />
        <StatCard 
          title="Pending Exams" 
          value={summary?.pendingExams} 
          icon={CheckCircle} 
          color="gold"
        />
        <StatCard 
          title="Room Efficiency" 
          value={`${summary?.roomOccupancyEfficiency}%`} 
          icon={Building} 
          color="blue"
        />
        <StatCard 
          title="Optimal Workload" 
          value={summary?.workloadDistribution?.find(w => w.name === 'Optimal')?.value || 0} 
          icon={Users} 
          color="emerald"
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Exam Completion Chart */}
        <div className="bg-white border border-slate-200 shadow-sm p-6 rounded-2xl">
          <h3 className="text-lg font-semibold text-slate-800 mb-6 flex items-center gap-2">
            <TrendingUp size={20} className="text-emerald-600" />
            Exam Conduction Progress
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={examProgressData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                  stroke="none"
                >
                  {examProgressData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', color: '#1e293b' }}
                  itemStyle={{ color: '#1e293b' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-8 mt-4">
            {examProgressData.map(item => (
              <div key={item.name} className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }}></div>
                <span className="text-sm text-slate-600">{item.name} ({item.value})</span>
              </div>
            ))}
          </div>
        </div>

        {/* Faculty Load Distribution */}
        <div className="bg-white border border-slate-200 shadow-sm p-6 rounded-2xl">
          <h3 className="text-lg font-semibold text-slate-800 mb-6 flex items-center gap-2">
            <Briefcase size={20} className="text-amber-500" />
            Faculty Workload Distribution
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={workloadData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip 
                  cursor={{ fill: 'rgba(0,0,0,0.05)' }}
                  contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', color: '#1e293b' }}
                />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {workloadData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-center text-sm text-slate-500 mt-4">
            Identifies overworked, optimal, and underutilized faculty members.
          </p>
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ title, value, icon: Icon, color }) => {
  const colorMap = {
    emerald: 'text-emerald-600 bg-emerald-100 border-emerald-200',
    gold:    'text-amber-600 bg-amber-100 border-amber-200',
    red:     'text-red-600 bg-red-100 border-red-200',
    blue:    'text-blue-600 bg-blue-100 border-blue-200'
  };

  return (
    <div className="bg-white border border-slate-200 shadow-sm p-6 rounded-2xl hover:border-slate-300 hover:shadow transition-all group">
      <div className="flex items-start justify-between">
        <div className={`p-3 rounded-xl border ${colorMap[color]}`}>
          <Icon size={24} />
        </div>
        <div className="text-right">
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <h4 className="text-3xl font-bold text-slate-800 mt-1">{value !== undefined ? value : '--'}</h4>
        </div>
      </div>
    </div>
  );
};

export default DeanDashboard;

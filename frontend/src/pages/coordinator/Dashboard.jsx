import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import StatCard from '../../components/coordinator/StatCard';
import PhaseIndicator from '../../components/coordinator/PhaseIndicator';
import { Calendar, Users, Briefcase, FileText, CheckCircle, AlertTriangle } from 'lucide-react';

const CoordDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await api.get('/coordinator/stats');
        if (res.success) setStats(res.stats);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  // Determine current phase based on stats
  let currentPhase = 1;
  if (stats) {
    if (stats.preferenceWindowOpen) currentPhase = 2;
    else if (stats.unallocated > 0) currentPhase = 3;
    else if (stats.absentCount > 0 || stats.makeupCount > 0) currentPhase = 4;
    else if (stats.totalExams > 0 && stats.unallocated === 0) currentPhase = 4;
  }

  if (loading) return <div className="p-8 text-center text-slate-400">Loading Dashboard...</div>;

  return (
    <div className="bg-slate-50 min-h-full p-6">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-800 mb-4">Coordinator Command Center</h1>
        <PhaseIndicator currentPhase={currentPhase} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Total Exams" 
          value={stats?.totalExams || 0} 
          icon={Calendar} 
          color="emerald"
        />
        <StatCard 
          title="Unallocated Exams" 
          value={stats?.unallocated || 0} 
          icon={Briefcase} 
          color={stats?.unallocated > 0 ? "gold" : "emerald"}
          subtext={stats?.unallocated > 0 ? "Requires attention" : "All set"}
        />
        <StatCard 
          title="Pending Makeups" 
          value={stats?.makeupCount || 0} 
          icon={AlertTriangle} 
          color={stats?.makeupCount > 0 ? "gold" : "emerald"}
        />
        <StatCard 
          title="Pref Responses" 
          value={stats?.prefResponseCount || 0} 
          icon={CheckCircle} 
          color="emerald"
        />
      </div>

      <div className="mt-8 bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <h3 className="text-lg font-semibold text-slate-800 mb-4">Quick Action Needed</h3>
        {currentPhase === 1 && <p className="text-slate-600">Upload your CSV data to begin the allocation cycle.</p>}
        {currentPhase === 2 && <p className="text-slate-600">Wait for faculty preferences, then close the preference window.</p>}
        {currentPhase === 3 && <p className="text-slate-600">Run the Smart Allocation algorithm for unallocated exams.</p>}
        {currentPhase === 4 && <p className="text-slate-600">Monitor exceptions and schedule makeup exams.</p>}
      </div>
    </div>
  );
};

export default CoordDashboard;

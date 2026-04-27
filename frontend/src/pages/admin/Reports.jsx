import { useState, useEffect } from 'react';
import api from '../../services/api';
import Card from '../../components/common/Card';
import Table from '../../components/common/Table';
import Button from '../../components/common/Button';
import { Download, PieChart as PieChartIcon, Activity } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { formatTime, formatDate } from '../../utils/helpers';

const Reports = () => {
  const [examSummary, setExamSummary] = useState([]);
  const [workload, setWorkload] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [examRes, loadRes, logRes] = await Promise.all([
          api.get('/reports/exam-summary'),
          api.get('/reports/workload'),
          api.get('/reports/activity-logs?limit=10')
        ]);
        if (examRes.success) setExamSummary(examRes.exams);
        if (loadRes.success) setWorkload(loadRes.workload);
        if (logRes.success) setLogs(logRes.logs);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const workloadChartData = workload.map(w => ({
    name: w.name,
    value: w.total_duties
  })).slice(0, 10); // Top 10 for chart

  const COLORS = ['#2563EB', '#3B82F6', '#60A5FA', '#93C5FD', '#10B981', '#34D399', '#6EE7B7', '#F59E0B', '#FBBF24', '#FCD34D'];

  const workloadColumns = [
    { header: 'Faculty Name', accessor: 'name', className: 'font-bold text-slate-800' },
    { header: 'Designation', accessor: 'designation', className: 'capitalize' },
    { header: 'Total Duties', accessor: 'total_duties', className: 'text-center font-mono font-bold text-primary' },
    { header: 'Upcoming Duties', accessor: 'upcoming_duties', className: 'text-center' }
  ];

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Reports & Analytics</h1>
          <p className="text-sm text-slate-500 mt-1">Exportable summaries of scheduling and workload</p>
        </div>
        <a 
          href="/api/reports/export/excel" 
          target="_blank" 
          rel="noreferrer"
          className="btn btn-primary"
        >
          <Download size={18} />
          Export All (Excel)
        </a>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card title="Top Faculty Workload" className="lg:col-span-1 min-h-[400px]">
          <div className="h-64 mt-4 relative">
            {loading ? <div className="animate-pulse bg-slate-100 w-full h-full rounded-full"></div> : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={workloadChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {workloadChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <PieChartIcon className="text-slate-300" size={32} />
            </div>
          </div>
          <div className="mt-4 text-center text-xs text-slate-500">
            Shows top 10 faculty by total assigned duties
          </div>
        </Card>

        <Card title="Detailed Faculty Workload" className="lg:col-span-2">
          <Table columns={workloadColumns} data={workload} isLoading={loading} />
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card title="Recent Activity Logs" className="lg:col-span-1">
          <div className="space-y-4">
            {loading ? Array(5).fill().map((_, i) => <div key={i} className="h-10 bg-slate-100 rounded animate-pulse"></div>) : (
              logs.map(log => (
                <div key={log.id} className="flex gap-3 text-sm pb-4 border-b border-slate-50 last:border-0 last:pb-0">
                  <div className="mt-0.5 text-primary"><Activity size={16} /></div>
                  <div>
                    <p className="font-medium text-slate-700">{log.action.replace(/_/g, ' ')}</p>
                    <p className="text-slate-500 text-xs">by {log.users?.name || 'System'}</p>
                    <p className="text-slate-400 text-xs mt-0.5" title={formatTime(log.created_at)}>{formatDate(log.created_at)}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};

export default Reports;

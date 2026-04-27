import { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';
import { handleError, handleSuccess, formatDate, formatTime } from '../../utils/helpers';
import Card from '../../components/common/Card';
import Table from '../../components/common/Table';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import { Play, Search, Trash2, ShieldAlert } from 'lucide-react';

const Allocation = () => {
  const [allocations, setAllocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAutoLoading, setIsAutoLoading] = useState(false);
  const [conflicts, setConflicts] = useState([]);
  const [isConflictModalOpen, setConflictModalOpen] = useState(false);

  const fetchAllocations = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/allocation');
      if (res.success) setAllocations(res.allocations);
    } catch (err) {
      handleError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAllocations(); }, [fetchAllocations]);

  const runAutoAllocation = async () => {
    if (!Math.confirm?.('Run Smart Allocation? This will assign duties for all unstaffed exams.')) {
      if (!window.confirm('Run Smart Allocation? This will assign duties for all unstaffed exams.')) return;
    }
    try {
      setIsAutoLoading(true);
      const res = await api.post('/allocation/run', { dryRun: false });
      if (res.success) {
        handleSuccess(`Successfully allocated ${res.total} duties.`);
        if (res.conflicts?.length > 0) {
          setConflicts(res.conflicts);
          setConflictModalOpen(true);
        }
        fetchAllocations();
      }
    } catch (err) {
      handleError(err);
    } finally {
      setIsAutoLoading(false);
    }
  };

  const removeDuty = async (id) => {
    if (!window.confirm('Remove this duty allocation?')) return;
    try {
      const res = await api.delete(`/allocation/${id}`);
      if (res.success) {
        handleSuccess('Duty removed');
        fetchAllocations();
      }
    } catch (err) { handleError(err); }
  };

  const columns = [
    { 
      header: 'Exam', 
      render: (row) => (
        <div>
          <p className="font-bold text-slate-800">{row.exam?.subject?.name}</p>
          <p className="text-xs text-slate-500 font-mono mt-0.5">{row.exam?.subject?.code}</p>
        </div>
      ) 
    },
    { header: 'Date', render: (row) => formatDate(row.exam?.date) },
    { header: 'Time', render: (row) => `${formatTime(row.exam?.start_time)} - ${formatTime(row.exam?.end_time)}` },
    { 
      header: 'Faculty', 
      render: (row) => (
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 font-bold text-xs">
            {row.faculty?.name?.charAt(0)}
          </div>
          <div>
            <p className="font-medium text-slate-700">{row.faculty?.name}</p>
            <p className="text-xs text-slate-500 capitalize">{row.faculty?.designation}</p>
          </div>
        </div>
      )
    },
    { 
      header: 'Type', 
      render: (row) => (
        <span className={`badge ${row.is_manual ? 'badge-yellow' : 'badge-blue'}`}>
          {row.is_manual ? 'Manual' : 'System'}
        </span>
      )
    },
    {
      header: 'Actions',
      render: (row) => (
        <button onClick={() => removeDuty(row.id)} className="p-1.5 text-slate-400 hover:text-red-500 rounded hover:bg-red-50 transition-colors">
          <Trash2 size={16} />
        </button>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Duty Allocation</h1>
          <p className="text-sm text-slate-500 mt-1">Smart scheduling with conflict prevention</p>
        </div>
        <div className="flex gap-3">
          <Button variant="secondary" icon={Search}>Filters</Button>
          <Button icon={Play} onClick={runAutoAllocation} isLoading={isAutoLoading}>
            Run Auto-Allocate
          </Button>
        </div>
      </div>

      <Card className="p-0 overflow-hidden">
        <Table columns={columns} data={allocations} isLoading={loading} emptyMessage="No duties allocated yet." />
      </Card>

      <Modal isOpen={isConflictModalOpen} onClose={() => setConflictModalOpen(false)} title="Allocation Shortfalls" maxWidth="max-w-lg">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4 text-red-600">
            <ShieldAlert size={32} />
          </div>
          <h3 className="text-lg font-bold text-slate-800">Not Enough Faculty</h3>
          <p className="text-slate-600 mt-2 text-sm">
            The algorithm could not fulfill the required invigilator count for the following exams due to back-to-back constraints, subject conflicts, or overall shortage.
          </p>
        </div>
        
        <div className="space-y-3">
          {conflicts.map((c, i) => (
            <div key={i} className="bg-red-50 border border-red-100 p-4 rounded-xl">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-bold text-slate-800">{c.subjectCode}</p>
                  <p className="text-sm text-slate-600">{formatDate(c.date)}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-red-600">{c.available} / {c.required}</p>
                  <p className="text-xs text-red-500 uppercase tracking-wide">Available / Needed</p>
                </div>
              </div>
              <p className="text-xs text-slate-500 mt-2 p-2 bg-white rounded border border-red-100 italic">
                {c.message}
              </p>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
};

export default Allocation;

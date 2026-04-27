import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { toast } from 'react-toastify';
import PhaseIndicator from '../../components/coordinator/PhaseIndicator';
import AllocationDnDBoard from '../../components/coordinator/AllocationDnDBoard';
import { Check, Play, RefreshCw } from 'lucide-react';

const AllocationBoard = () => {
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [runningAlgo, setRunningAlgo] = useState(false);

  const fetchAllocations = async () => {
    setLoading(true);
    try {
      const res = await api.get('/coordinator/allocation/summary');
      if (res.success) setExams(res.exams);
    } catch (err) {
      toast.error('Failed to load allocation summary');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAllocations(); }, []);

  const handleRunAlgorithm = async (examId = null) => {
    setRunningAlgo(true);
    try {
      const payload = examId ? { examId } : {};
      const res = await api.post('/coordinator/allocation/run', payload);
      if (res.success) {
        toast.success(`Smart allocation completed successfully!`);
        fetchAllocations();
      }
    } catch (err) {
      toast.error(`Allocation failed. Please check seating capacity.`);
    } finally {
      setRunningAlgo(false);
    }
  };

  const publishAllocation = async (examId) => {
    try {
      const res = await api.post(`/coordinator/allocation/publish/${examId}`);
      if (res.success) {
        toast.success('Allocation Published to Faculty!');
        fetchAllocations();
      }
    } catch (err) {
      toast.error('Failed to publish allocation.');
    }
  };

  return (
    <div className="bg-slate-50 min-h-full p-6">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-800 mb-4">Smart Allocation Space (Phase 3)</h1>
        <PhaseIndicator currentPhase={3} />
      </div>

      <div className="flex justify-between items-center mb-6">
        <h3 className="text-lg font-semibold text-slate-800">Scheduled Exams Pipeline</h3>
        <button 
          onClick={() => handleRunAlgorithm()} 
          disabled={runningAlgo || loading}
          className="btn-primary px-6 py-2"
        >
          {runningAlgo ? <RefreshCw className="animate-spin" size={18} /> : <Play size={18} />}
          Run Bulk Smart Allocation
        </button>
      </div>

      {loading ? (
        <div className="text-center p-12 text-slate-500">Loading pipeline...</div>
      ) : exams.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-dashed border-slate-300 text-center p-12 text-slate-500">
          No exams scheduled. Proceed to Data Ingestion first.
        </div>
      ) : (
        <div className="space-y-6">
          {exams.map(exam => {
            const hasAllocation = exam.allocations && exam.allocations.length > 0;
            const isPublished = exam.allocation_published;

            return (
              <div key={exam.id} className={`bg-white rounded-xl shadow-sm border p-6 ${isPublished ? 'border-emerald-200 bg-emerald-50' : 'border-slate-200'}`}>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
                  <div>
                    <h2 className="text-xl font-bold flex items-center gap-3 text-slate-800">
                      {exam.subject?.name} 
                      {isPublished && <span className="bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs px-2 py-0.5 rounded flex items-center gap-1"><Check size={12}/> Published</span>}
                    </h2>
                    <p className="text-sm font-mono text-slate-500 mt-1">
                      {exam.date} • {exam.start_time} - {exam.end_time} • Code: {exam.subject_id}
                    </p>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    {!hasAllocation ? (
                      <button 
                        onClick={() => handleRunAlgorithm(exam.id)}
                        disabled={runningAlgo}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg text-sm transition-colors"
                      >
                        Auto-Allocate
                      </button>
                    ) : (
                      !isPublished && (
                        <button 
                          onClick={() => publishAllocation(exam.id)}
                          className="px-4 py-2 bg-white border border-emerald-500 hover:bg-emerald-50 text-emerald-600 font-medium rounded-lg text-sm transition-all shadow-sm"
                        >
                          Publish to Faculty
                        </button>
                      )
                    )}
                  </div>
                </div>

                {!hasAllocation ? (
                  <div className="p-8 text-center bg-slate-50 rounded-xl border border-slate-200 text-slate-500">
                    No faculty allocated yet. Run Auto-Allocate.
                  </div>
                ) : (
                  <div>
                    <div className="mb-2 text-sm text-slate-500 flex justify-between">
                      <span>Faculty Grid Review: You can drag faculty to reassign manually before publishing.</span>
                      <span>Total Assigned: <strong className="text-emerald-600">{exam.allocations.length}</strong></span>
                    </div>
                    <AllocationDnDBoard 
                      allocations={exam.allocations} 
                      onUpdate={fetchAllocations} 
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AllocationBoard;

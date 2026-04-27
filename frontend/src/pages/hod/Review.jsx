import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { toast } from 'react-toastify';
import { 
  FileCheck, 
  ChevronRight, 
  Calendar, 
  Users, 
  Clock,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  RotateCcw
} from 'lucide-react';
import OverallSystemReview from '../../components/hod/OverallSystemReview';
import ConflictBanner from '../../components/hod/ConflictBanner';
import ApprovalModal from '../../components/hod/ApprovalModal';

const HODReview = () => {
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [conflicts, setConflicts] = useState([]);
  const [showApprovalModal, setShowApprovalModal] = useState(false);

  useEffect(() => {
    fetchReviewData();
  }, []);

  const fetchReviewData = async () => {
    setLoading(true);
    try {
      const res = await api.get('/hod/review');
      if (res.success) setExams(res.exams);
    } catch (err) {
      toast.error('Failed to load draft schedules');
    } finally {
      setLoading(false);
    }
  };

  const handleHealthData = (data) => {
    if (data.conflicts) {
      setConflicts(data.conflicts);
    }
  };

  const handleGlobalApprove = async () => {
    if (conflicts.length > 0) {
      toast.error('Cannot approve schedule while critical conflicts exist.');
      return;
    }

    setProcessing(true);
    try {
      const res = await api.post('/hod/approve-master');
      if (res.success) {
        toast.success(res.message);
        fetchReviewData();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Master approval failed');
    } finally {
      setProcessing(false);
    }
  };

  const handleRequestRevision = async (notes) => {
    setProcessing(true);
    try {
      const res = await api.post('/hod/request-revision', { notes });
      if (res.success) {
        toast.info('Revision requested. Coordinator will be alerted.');
        setShowApprovalModal(false);
        fetchReviewData();
      }
    } catch (err) {
      toast.error('Failed to submit revision request');
    } finally {
      setProcessing(false);
    }
  };

  if (loading) return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 flex items-center justify-center">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500"></div>
    </div>
  );

  const pendingCount = exams.length;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 p-6 lg:p-8 space-y-6">
      {/* SaaS Dashboard Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-5">
          <div className="w-16 h-16 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600 border border-emerald-100 shadow-inner">
            <FileCheck size={32} />
          </div>
          <div>
            <h2 className="text-3xl font-bold text-slate-800 tracking-tight">HOD Command Center</h2>
            <p className="text-slate-500 font-medium mt-1 flex items-center gap-2">
              <span className="flex h-2 w-2 rounded-full bg-amber-400 animate-pulse"></span>
              {pendingCount} Pending Exam Schedules awaiting review
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button 
            onClick={() => setShowApprovalModal(true)}
            className="px-6 py-3 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 font-bold text-sm transition-all flex items-center gap-2"
          >
            <RotateCcw size={18} />
            Reject & Request Changes
          </button>
          <button 
            disabled={processing || conflicts.length > 0 || pendingCount === 0}
            onClick={handleGlobalApprove}
            className={`px-8 py-3 rounded-xl font-black text-sm transition-all shadow-lg flex items-center gap-2
              ${conflicts.length > 0 || pendingCount === 0
                ? 'bg-slate-200 text-slate-400 cursor-not-allowed' 
                : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-emerald-200 active:scale-95'}
            `}
          >
            <ShieldCheck size={18} />
            {processing ? 'Processing...' : 'Approve Master Schedule'}
          </button>
        </div>
      </div>

      <OverallSystemReview onDataLoad={handleHealthData} />

      <ConflictBanner conflicts={conflicts} />

      {pendingCount === 0 ? (
        <div className="bg-white border-2 border-dashed border-slate-200 p-20 rounded-3xl text-center">
          <div className="w-20 h-20 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-6 text-emerald-500">
            <CheckCircle2 size={40} />
          </div>
          <h3 className="text-2xl font-bold text-slate-800">All Clear!</h3>
          <p className="text-slate-500 mt-2 max-w-sm mx-auto">The master schedule is fully authorized and published. No pending items require your attention.</p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex items-center justify-between px-2">
            <h3 className="text-xl font-bold text-slate-800">Schedule Details</h3>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Live Preview</span>
          </div>

          <div className="grid grid-cols-1 gap-6">
            {exams.map(exam => (
              <div key={exam.id} className="bg-white border border-slate-200 shadow-sm rounded-2xl overflow-hidden group hover:border-emerald-300 transition-all duration-300">
                <div className="p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
                  <div className="flex-1 space-y-4">
                    <div className="flex items-center gap-4">
                      <div className="px-3 py-1 bg-slate-100 text-slate-600 rounded-lg font-mono text-xs font-bold border border-slate-200">
                        {exam.subject?.code}
                      </div>
                      <h4 className="text-xl font-bold text-slate-800 group-hover:text-emerald-700 transition-colors">{exam.subject?.name}</h4>
                    </div>
                    
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 border border-blue-100">
                          <Calendar size={18} />
                        </div>
                        <div>
                          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Date</p>
                          <p className="text-sm font-bold text-slate-700">{new Date(exam.date).toLocaleDateString()}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600 border border-amber-100">
                          <Clock size={18} />
                        </div>
                        <div>
                          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Time Slot</p>
                          <p className="text-sm font-bold text-slate-700">{exam.start_time}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600 border border-emerald-100">
                          <Users size={18} />
                        </div>
                        <div>
                          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Allocation</p>
                          <p className="text-sm font-bold text-slate-700">{exam.allocations?.length || 0} Faculty</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-600 border border-slate-100">
                          <AlertCircle size={18} />
                        </div>
                        <div>
                          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Status</p>
                          <p className={`text-sm font-bold ${exam.approval_status === 'Needs Revision' ? 'text-amber-500' : 'text-slate-700'}`}>
                            {exam.approval_status}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex-shrink-0 lg:pl-8 lg:border-l border-slate-100">
                    <ChevronRight className="text-slate-300 group-hover:text-emerald-500 group-hover:translate-x-1 transition-all" size={32} />
                  </div>
                </div>

                {/* Expanded Allocation List */}
                <div className="bg-slate-50/50 p-6 border-t border-slate-100">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {exam.allocations?.map(alloc => (
                      <div key={alloc.id} className="bg-white p-4 rounded-xl border border-slate-200 flex items-center gap-4 hover:shadow-md transition-shadow">
                        <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center border-2 border-white shadow-sm overflow-hidden">
                           <div className="text-emerald-600 font-black text-sm">{alloc.faculty?.name.charAt(0)}</div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-slate-800 text-sm truncate">{alloc.faculty?.name}</p>
                          <p className="text-[11px] text-slate-500 font-medium">
                            Room {alloc.classroom?.raw_code} • {alloc.faculty?.designation}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <ApprovalModal 
        isOpen={showApprovalModal} 
        onClose={() => setShowApprovalModal(false)}
        onConfirm={handleRequestRevision}
        loading={processing}
      />
    </div>
  );
};

export default HODReview;

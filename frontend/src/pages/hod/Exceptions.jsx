import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { 
  ShieldAlert, 
  User, 
  Search,
  Info,
  Check,
  X,
  AlertCircle,
  FilePlus,
  Filter
} from 'lucide-react';
import { toast } from 'react-toastify';

const HODExceptions = () => {
  const [activeTab, setActiveTab] = useState('student');
  const [exceptions, setExceptions] = useState([]);
  const [facultyExceptions, setFacultyExceptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Batch Actions State
  const [selectedIds, setSelectedIds] = useState([]);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchExceptions();
  }, []);

  const fetchExceptions = async () => {
    try {
      setLoading(true);
      const res = await api.get('/hod/exceptions-oversight');
      if (res.success) setExceptions(res.exceptions);

      const facRes = await api.get('/hod/faculty-exceptions');
      if (facRes.success) setFacultyExceptions(facRes.exceptions);
    } catch (err) {
      toast.error('Failed to load exceptions oversight data');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      const pendingIds = exceptions
        .filter(ex => ex.approval_status === 'Pending_Dean_Approval')
        .map(ex => ex.id);
      setSelectedIds(pendingIds);
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectOne = (id) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter(i => i !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const handleBatchAction = async (action) => {
    if (selectedIds.length === 0) return;
    
    if (action === 'Rejected' && !rejectionReason) {
      setIsRejectModalOpen(true);
      return;
    }

    try {
      setActionLoading(true);
      const res = await api.post('/hod/review-exceptions', {
        recordIds: selectedIds,
        action,
        rejectionReason: action === 'Rejected' ? rejectionReason : null
      });

      if (res.success) {
        toast.success(res.message);
        setIsRejectModalOpen(false);
        setRejectionReason('');
        setSelectedIds([]);
        fetchExceptions(); 
      }
    } catch (err) {
      toast.error(err.response?.data?.message || `Failed to ${action} cases`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleFacultyAction = async (exceptionId, action, remarks) => {
    try {
      setActionLoading(true);
      const res = await api.post('/hod/faculty-exception-action', {
        exceptionId,
        action,
        remarks
      });
      if (res.success) {
        toast.success(res.message);
        fetchExceptions();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    } finally {
      setActionLoading(false);
    }
  };

  const filtered = exceptions.filter(ex => 
    ex.student?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    ex.student?.roll_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
    ex.exam?.subject?.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const pendingCount = exceptions.filter(ex => ex.approval_status === 'Pending_Dean_Approval').length;

  if (loading) return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center">
      <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-emerald-500"></div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 p-6 lg:p-10 space-y-8">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-emerald-100 text-emerald-600 rounded-lg">
              <FilePlus size={20} />
            </div>
            <h2 className="text-3xl font-black text-slate-800 tracking-tight">
              Special Cases Review
            </h2>
          </div>
          <p className="text-slate-500 font-medium max-w-lg">
            Review valid absence reports and authorize automated makeup exam creation with smart micro-allocation.
          </p>
        </div>

        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-4 bg-white p-1.5 rounded-2xl border border-slate-200 shadow-sm w-fit">
            <button
              onClick={() => setActiveTab('student')}
              className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${
                activeTab === 'student' ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-200' : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              Student Absences
            </button>
            <button
              onClick={() => setActiveTab('faculty')}
              className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${
                activeTab === 'faculty' ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-200' : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              Faculty Exceptions
            </button>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="relative group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-500 transition-colors" size={18} />
              <input 
                type="text" 
                placeholder={activeTab === 'student' ? "Search student or subject..." : "Search faculty or subject..."}
                className="pl-12 pr-6 py-3 bg-white border border-slate-200 rounded-2xl text-sm text-slate-800 focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none w-full md:w-80 transition-all shadow-sm"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <button className="p-3 bg-white border border-slate-200 rounded-2xl text-slate-400 hover:text-slate-600 transition-colors shadow-sm">
              <Filter size={20} />
            </button>
          </div>
        </div>
      </div>

      {/* Batch Actions Bar */}
      {selectedIds.length > 0 && (
        <div className="flex items-center justify-between bg-white border-2 border-emerald-500/20 p-5 rounded-3xl shadow-xl shadow-emerald-500/5 animate-in slide-in-from-top-4 duration-300">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-emerald-500 text-white rounded-full flex items-center justify-center font-bold text-lg">
              {selectedIds.length}
            </div>
            <div>
              <p className="text-emerald-900 font-bold">Actions for selected cases</p>
              <p className="text-emerald-600 text-xs font-medium uppercase tracking-widest">Automation Ready</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
             <button 
              onClick={() => setIsRejectModalOpen(true)}
              disabled={actionLoading}
              className="px-6 py-2.5 bg-white hover:bg-red-50 text-red-600 border border-red-200 rounded-xl font-bold text-sm transition-all flex items-center gap-2"
            >
              <X size={18} /> Reject Selected
            </button>
            <button 
              onClick={() => handleBatchAction('Approved')}
              disabled={actionLoading}
              className="px-8 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-sm transition-all flex items-center gap-2 shadow-lg shadow-emerald-200 active:scale-95"
            >
              <Check size={18} /> Approve & Micro-Allocate
            </button>
          </div>
        </div>
      )}

      <div className="bg-white border border-slate-200 shadow-sm rounded-[2rem] overflow-hidden">
        <div className="overflow-x-auto">
          {activeTab === 'student' ? (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-100">
                  <th className="px-8 py-6">
                    <div className="flex items-center">
                      <input 
                        type="checkbox" 
                        className="w-5 h-5 rounded-lg border-slate-300 text-emerald-600 focus:ring-emerald-500/20 transition-all cursor-pointer"
                        onChange={handleSelectAll}
                        checked={selectedIds.length === pendingCount && pendingCount > 0}
                      />
                    </div>
                  </th>
                  <th className="px-6 py-6 font-black text-slate-400 text-[10px] uppercase tracking-[0.2em]">Student Identity</th>
                  <th className="px-6 py-6 font-black text-slate-400 text-[10px] uppercase tracking-[0.2em]">Exam Context</th>
                  <th className="px-6 py-6 font-black text-slate-400 text-[10px] uppercase tracking-[0.2em]">Verification / Reason</th>
                  <th className="px-6 py-6 font-black text-slate-400 text-[10px] uppercase tracking-[0.2em]">Process Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-8 py-6">
                      {item.approval_status === 'Pending_Dean_Approval' ? (
                        <input 
                          type="checkbox" 
                          className="w-5 h-5 rounded-lg border-slate-300 text-emerald-600 focus:ring-emerald-500/20 transition-all cursor-pointer"
                          checked={selectedIds.includes(item.id)}
                          onChange={() => handleSelectOne(item.id)}
                        />
                      ) : (
                        <div className="w-5 h-5 flex items-center justify-center">
                           <div className="w-1 h-1 bg-slate-300 rounded-full" />
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-6">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-emerald-600 border border-slate-200 group-hover:bg-white group-hover:border-emerald-200 transition-all">
                          <User size={20} />
                        </div>
                        <div>
                          <p className="font-bold text-slate-800 text-base">{item.student?.name}</p>
                          <p className="text-xs text-slate-400 font-mono font-medium">{item.student?.roll_number}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-6">
                      <div className="space-y-1">
                        <p className="text-slate-800 font-bold">{item.exam?.subject?.name}</p>
                        <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider flex items-center gap-2">
                          <span>{new Date(item.exam?.date).toLocaleDateString()}</span>
                          <span className="w-1 h-1 bg-slate-300 rounded-full" />
                          <span>{item.exam?.start_time}</span>
                        </p>
                      </div>
                    </td>
                    <td className="px-6 py-6">
                      <div className="flex items-start gap-3 max-w-sm bg-slate-50 group-hover:bg-white p-3 rounded-xl border border-transparent group-hover:border-slate-100 transition-all">
                        <Info size={16} className="text-blue-500 mt-0.5 flex-shrink-0" />
                        <p className="text-slate-600 text-xs font-medium leading-relaxed">
                          "{item.reason || 'No detailed reason provided.'}"
                        </p>
                      </div>
                    </td>
                    <td className="px-6 py-6">
                      <div className="flex flex-col gap-2">
                        {item.approval_status === 'Pending_Dean_Approval' && (
                           <span className="inline-flex items-center px-3 py-1 rounded-full bg-amber-50 text-amber-600 text-[10px] font-black uppercase tracking-widest border border-amber-100 w-fit">
                             Pending Verification
                           </span>
                        )}
                        {item.approval_status === 'Approved' && (
                           <span className="inline-flex items-center px-3 py-1 rounded-full bg-emerald-50 text-emerald-600 text-[10px] font-black uppercase tracking-widest border border-emerald-100 w-fit">
                             Authorized
                           </span>
                        )}
                        {item.approval_status === 'Rejected' && (
                           <div className="flex flex-col gap-1.5">
                             <span className="inline-flex items-center px-3 py-1 rounded-full bg-red-50 text-red-600 text-[10px] font-black uppercase tracking-widest border border-red-100 w-fit">
                               Rejected
                             </span>
                             <p className="text-[10px] text-slate-400 font-medium italic flex items-center gap-1">
                               <AlertCircle size={10} className="text-red-400" /> {item.rejection_reason}
                             </p>
                           </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan="5" className="px-8 py-20 text-center">
                      <div className="max-w-xs mx-auto opacity-40">
                        <ShieldAlert size={48} className="mx-auto mb-4 text-slate-300" />
                        <p className="text-slate-500 font-bold">No matching cases found in current oversight.</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-100">
                  <th className="px-8 py-6 font-black text-slate-400 text-[10px] uppercase tracking-[0.2em]">Faculty</th>
                  <th className="px-6 py-6 font-black text-slate-400 text-[10px] uppercase tracking-[0.2em]">Duty Context</th>
                  <th className="px-6 py-6 font-black text-slate-400 text-[10px] uppercase tracking-[0.2em]">Exception Reason</th>
                  <th className="px-6 py-6 font-black text-slate-400 text-[10px] uppercase tracking-[0.2em]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {facultyExceptions.filter(ex => 
                  ex.faculty?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                  ex.exam?.subject?.name.toLowerCase().includes(searchTerm.toLowerCase())
                ).map((ex) => (
                  <tr key={ex.id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-orange-50 flex items-center justify-center text-orange-600 border border-orange-100">
                          <User size={20} />
                        </div>
                        <div>
                          <p className="font-bold text-slate-800 text-base">{ex.faculty?.name}</p>
                          <p className="text-xs text-slate-400 font-medium uppercase tracking-widest">{ex.faculty?.designation}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-6">
                      <div className="space-y-1">
                        <p className="text-slate-800 font-bold">{ex.exam?.subject?.name}</p>
                        <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">
                          {new Date(ex.exam?.date).toLocaleDateString()} • {ex.exam?.start_time}
                        </p>
                      </div>
                    </td>
                    <td className="px-6 py-6">
                      <div className="bg-amber-50 group-hover:bg-white p-3 rounded-xl border border-transparent group-hover:border-amber-100 transition-all max-w-sm">
                        <p className="text-amber-800 text-xs font-medium leading-relaxed italic">
                          "{ex.reason}"
                        </p>
                      </div>
                    </td>
                    <td className="px-6 py-6">
                      {ex.status === 'Pending' ? (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleFacultyAction(ex.id, 'Approved', 'Approved by HOD')}
                            className="p-2 bg-emerald-50 text-emerald-600 hover:bg-emerald-600 hover:text-white rounded-lg transition-all border border-emerald-100"
                            title="Approve Exception"
                          >
                            <Check size={18} />
                          </button>
                          <button
                            onClick={() => handleFacultyAction(ex.id, 'Rejected', 'Reason not sufficient')}
                            className="p-2 bg-red-50 text-red-600 hover:bg-red-600 hover:text-white rounded-lg transition-all border border-red-100"
                            title="Reject Exception"
                          >
                            <X size={18} />
                          </button>
                        </div>
                      ) : (
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${
                          ex.status === 'Approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-red-50 text-red-700 border-red-100'
                        }`}>
                          {ex.status}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
                {facultyExceptions.length === 0 && (
                  <tr>
                    <td colSpan="4" className="px-8 py-20 text-center">
                       <p className="text-slate-400 font-bold italic">No faculty exceptions reported.</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Rejection Modal */}
      {isRejectModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-md p-8 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center gap-4 mb-6">
              <div className="p-3 bg-red-50 text-red-600 rounded-2xl">
                <ShieldAlert size={24} />
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-800">Confirm Rejection</h3>
                <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">Auditing Required</p>
              </div>
            </div>
            
            <p className="text-sm text-slate-600 mb-6 leading-relaxed">
              You are rejecting <span className="font-bold text-slate-800">{selectedIds.length} special case(s)</span>. Please provide a clear justification for this action.
            </p>

            <textarea
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-slate-800 placeholder-slate-400 focus:ring-4 focus:ring-red-500/10 focus:border-red-500 outline-none resize-none h-36 transition-all"
              placeholder="Reason for rejection (e.g., Missing medical certificate, past deadline...)"
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
            ></textarea>

            <div className="flex justify-end gap-3 mt-8">
              <button 
                onClick={() => setIsRejectModalOpen(false)}
                className="px-6 py-3 rounded-2xl font-bold text-slate-500 hover:bg-slate-100 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={() => handleBatchAction('Rejected')}
                disabled={!rejectionReason || actionLoading}
                className="px-8 py-3 bg-red-600 hover:bg-red-700 text-white rounded-2xl font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-red-200 flex items-center gap-2"
              >
                {actionLoading ? 'Executing...' : 'Confirm Rejection'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HODExceptions;

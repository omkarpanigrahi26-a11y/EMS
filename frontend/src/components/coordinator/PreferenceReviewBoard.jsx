import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { toast } from 'react-toastify';
import { Mail, CheckCircle2, AlertCircle, ChevronLeft, ChevronRight } from 'lucide-react';

const PreferenceReviewBoard = () => {
  const [data, setData] = useState({ submitted: [], pending: [] });
  const [loading, setLoading] = useState(true);
  const [sendingReminder, setSendingReminder] = useState(null);

  // Pagination for submitted table
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const fetchPreferences = async () => {
    try {
      const res = await api.get('/coordinator/faculty-preferences');
      if (res.success) {
        setData({ submitted: res.submitted, pending: res.pending });
      }
    } catch (err) {
      toast.error('Failed to load faculty preferences.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPreferences();
  }, []);

  const handleSendReminder = async (facultyId, facultyName) => {
    setSendingReminder(facultyId);
    try {
      const res = await api.post('/coordinator/faculty-preferences/remind', { facultyId });
      if (res.success) {
        toast.success(`Reminder sent to ${facultyName}`);
      }
    } catch (err) {
      toast.error('Failed to send reminder.');
    } finally {
      setSendingReminder(null);
    }
  };

  const handleAction = async (prefId, action) => {
    try {
      const res = await api.post(`/coordinator/preferences/${prefId}/${action}`);
      if (res.success) {
        toast.success(`Preference ${action === 'approve' ? 'approved ✓' : 'rejected'}`);
        setData(prev => ({
          ...prev,
          submitted: prev.submitted.map(p => p.id === prefId ? { ...p, status: action === 'approve' ? 'Approved' : 'Rejected' } : p)
        }));
      }
    } catch (err) {
      toast.error(`Failed to ${action} preference`);
    }
  };

  const handleApproveAll = async () => {
    if (!window.confirm('Are you sure you want to approve all pending preferences?')) return;
    try {
      const res = await api.post('/coordinator/preferences/approve-all');
      if (res.success) {
        toast.success(res.message);
        setData(prev => ({
          ...prev,
          submitted: prev.submitted.map(p => p.status === 'Pending' ? { ...p, status: 'Approved' } : p)
        }));
      }
    } catch (err) {
      toast.error('Failed to approve all preferences');
    }
  };

  // Pagination logic
  const totalPages = Math.ceil(data.submitted.length / itemsPerPage) || 1;
  const paginatedSubmitted = data.submitted.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  if (loading) {
    return (
      <div className="flex space-x-6 animate-pulse mt-6">
        <div className="w-2/3 h-96 bg-slate-100 rounded-xl"></div>
        <div className="w-1/3 h-96 bg-slate-100 rounded-xl"></div>
      </div>
    );
  }

  const submissionPercentage = data.submitted.length === 0 && data.pending.length === 0 
    ? 0 
    : Math.round((new Set(data.submitted.map(s => s.faculty_id)).size / (new Set(data.submitted.map(s => s.faculty_id)).size + data.pending.length)) * 100);

  return (
    <div className="mt-8">
      {/* Overview Stat */}
      <div className="mb-6 flex items-center justify-between bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg ${submissionPercentage >= 60 ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
            {submissionPercentage >= 60 ? <CheckCircle2 size={24} /> : <AlertCircle size={24} />}
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-500">Submission Rate</h3>
            <p className="text-xl font-bold text-slate-800">{submissionPercentage}% Submitted</p>
          </div>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Left Column: Submitted Preferences Table */}
        <div className="w-full lg:w-2/3 bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden flex flex-col">
          <div className="p-5 border-b border-gray-100 flex justify-between items-center">
            <div className="flex items-center gap-4">
              <h3 className="text-lg font-bold text-slate-800">Submitted Preferences</h3>
              <span className="text-sm text-slate-500 bg-slate-100 px-3 py-1 rounded-full font-medium">
                Total Entries: {data.submitted.length}
              </span>
            </div>
            {data.submitted.some(p => p.status === 'Pending') && (
              <button
                onClick={handleApproveAll}
                className="flex items-center gap-2 px-4 py-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 shadow-md shadow-emerald-600/20 text-xs font-bold transition-all"
              >
                <CheckCircle2 size={14} />
                Approve All Pending
              </button>
            )}
          </div>
          
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider">
                  <th className="p-4 font-semibold border-b border-gray-200">Faculty Name</th>
                  <th className="p-4 font-semibold border-b border-gray-200">Preferred Exam</th>
                  <th className="p-4 font-semibold border-b border-gray-200">Priority</th>
                  <th className="p-4 font-semibold border-b border-gray-200">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {paginatedSubmitted.length > 0 ? paginatedSubmitted.map((pref) => (
                  <tr key={pref.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-4">
                      <p className="font-semibold text-slate-800">{pref.faculty_name}</p>
                      <p className="text-xs text-slate-500">{pref.designation} • Duties: {pref.duty_count}</p>
                    </td>
                    <td className="p-4">
                      <p className="text-sm text-slate-800">{pref.exam}</p>
                      <p className="text-xs text-slate-500">{pref.date} ({pref.time})</p>
                    </td>
                    <td className="p-4">
                      <span className={`text-xs px-2 py-1 rounded-md font-medium border ${
                        pref.priority === 1 ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                        pref.priority === 2 ? 'bg-amber-50 text-amber-700 border-amber-200' :
                        'bg-red-50 text-red-700 border-red-200'
                      }`}>
                        Priority {pref.priority}
                      </span>
                    </td>
                    <td className="p-4">
                      {pref.status === 'Pending' ? (
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleAction(pref.id, 'approve')}
                            className="flex items-center gap-1 text-xs font-bold bg-amber-500 text-white px-3 py-1 rounded-lg hover:bg-amber-600 transition-colors shadow-sm"
                          >
                            <CheckCircle2 size={12} />
                            Approve
                          </button>
                          <button
                            onClick={() => handleAction(pref.id, 'reject')}
                            className="text-xs font-bold text-slate-500 bg-slate-100 px-3 py-1 rounded-lg hover:bg-slate-200 transition-colors"
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className={`inline-flex items-center gap-1 text-xs font-black uppercase tracking-wider px-2 py-1 rounded-lg border ${
                          pref.status === 'Approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-red-50 text-red-700 border-red-100'
                        }`}>
                          {pref.status === 'Approved' ? <CheckCircle2 size={12} /> : <AlertCircle size={12} />}
                          {pref.status}
                        </span>
                      )}
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan="4" className="p-8 text-center text-slate-500">
                      No preferences have been submitted yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="p-4 border-t border-gray-100 flex items-center justify-between bg-slate-50">
              <span className="text-sm text-slate-500">
                Page {currentPage} of {totalPages}
              </span>
              <div className="flex gap-2">
                <button 
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="p-1 rounded-md text-slate-600 hover:bg-slate-200 disabled:opacity-50 transition-colors"
                >
                  <ChevronLeft size={20} />
                </button>
                <button 
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="p-1 rounded-md text-slate-600 hover:bg-slate-200 disabled:opacity-50 transition-colors"
                >
                  <ChevronRight size={20} />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Pending Action List */}
        <div className="w-full lg:w-1/3 bg-white border border-gray-200 rounded-xl shadow-sm flex flex-col max-h-[600px]">
          <div className="p-5 border-b border-gray-100">
            <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              Pending Actions
              <span className="bg-amber-100 text-amber-700 text-xs py-0.5 px-2 rounded-full">
                {data.pending.length} Missing
              </span>
            </h3>
            <p className="text-xs text-slate-500 mt-1">Faculty who haven't submitted preferences.</p>
          </div>
          
          <div className="overflow-y-auto custom-scrollbar flex-1 p-2">
            {data.pending.length > 0 ? (
              <ul className="space-y-1">
                {data.pending.map((faculty) => (
                  <li key={faculty.id} className="flex items-center justify-between p-3 hover:bg-slate-50 rounded-lg group transition-colors">
                    <div>
                      <p className="text-sm font-semibold text-slate-800">{faculty.name}</p>
                      <p className="text-xs text-slate-500">{faculty.designation}</p>
                    </div>
                    <button
                      onClick={() => handleSendReminder(faculty.id, faculty.name)}
                      disabled={sendingReminder === faculty.id}
                      className="text-blue-600 bg-blue-50 hover:bg-blue-100 p-2 rounded-md transition-colors disabled:opacity-50 flex items-center gap-2"
                      title={`Send Reminder to ${faculty.name}`}
                    >
                      {sendingReminder === faculty.id ? (
                        <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                      ) : (
                        <Mail size={16} />
                      )}
                      <span className="text-xs font-medium hidden group-hover:inline-block">Remind</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="h-full flex flex-col items-center justify-center p-8 text-center">
                <CheckCircle2 size={48} className="text-emerald-200 mb-3" />
                <p className="text-slate-500 text-sm">All faculty have submitted their preferences!</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PreferenceReviewBoard;

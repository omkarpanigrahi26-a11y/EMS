import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { toast } from 'react-toastify';
import { CheckCircle, XCircle, Clock, BookOpen, User, Briefcase, Filter } from 'lucide-react';

// ── Status badge ───────────────────────────────────────────────
const StatusBadge = ({ status }) => {
  const styles = {
    Pending:  'bg-amber-50 text-amber-700 border-amber-200',
    Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Rejected: 'bg-red-50 text-red-600 border-red-200',
  };
  const icons = {
    Pending:  <Clock size={11} />,
    Approved: <CheckCircle size={11} />,
    Rejected: <XCircle size={11} />,
  };
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-[11px] font-black uppercase tracking-widest ${styles[status] || styles.Pending}`}>
      {icons[status]}
      {status}
    </span>
  );
};

// ── Designation tag ────────────────────────────────────────────
const DesigTag = ({ designation }) => {
  const map = {
    professor: { label: 'Professor', cls: 'bg-stone-800 text-white' },
    associate: { label: 'Associate Prof.', cls: 'bg-stone-600 text-white' },
    assistant: { label: 'Asst. Prof.', cls: 'bg-stone-200 text-stone-700' },
  };
  const d = map[designation] || { label: designation, cls: 'bg-stone-100 text-stone-500' };
  return (
    <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${d.cls}`}>
      {d.label}
    </span>
  );
};

// ═══════════════════════════════════════════════════════════════
// PREFERENCE APPROVAL BOARD
// ═══════════════════════════════════════════════════════════════
const PreferenceApprovalBoard = () => {
  const [prefs, setPrefs]       = useState([]);
  const [loading, setLoading]   = useState(true);
  const [filter, setFilter]     = useState('Pending');
  const [working, setWorking]   = useState(null); // prefId currently being processed

  const fetchPrefs = async () => {
    setLoading(true);
    try {
      const res = await api.get('/coordinator/preferences/board');
      if (res.success) setPrefs(res.preferences);
    } catch (err) {
      toast.error('Failed to load preference board');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchPrefs(); }, []);

  const handleAction = async (prefId, action) => {
    setWorking(prefId);
    try {
      const res = await api.post(`/coordinator/preferences/${prefId}/${action}`);
      if (res.success) {
        toast.success(`Preference ${action === 'approve' ? 'approved ✓' : 'rejected'}`);
        setPrefs(prev => prev.map(p =>
          p.id === prefId
            ? { ...p, status: action === 'approve' ? 'Approved' : 'Rejected' }
            : p
        ));
      }
    } catch (err) {
      toast.error(`Failed to ${action} preference`);
    } finally {
      setWorking(null);
    }
  };

  const handleApproveAll = async () => {
    if (!window.confirm('Are you sure you want to approve all pending preferences?')) return;
    setLoading(true);
    try {
      const res = await api.post('/coordinator/preferences/approve-all');
      if (res.success) {
        toast.success(res.message);
        setPrefs(prev => prev.map(p =>
          p.status === 'Pending' ? { ...p, status: 'Approved' } : p
        ));
      }
    } catch (err) {
      toast.error('Failed to approve all preferences');
    } finally {
      setLoading(false);
    }
  };

  const filtered = prefs.filter(p => filter === 'All' ? true : p.status === filter);

  const counts = {
    All:      prefs.length,
    Pending:  prefs.filter(p => p.status === 'Pending').length,
    Approved: prefs.filter(p => p.status === 'Approved').length,
    Rejected: prefs.filter(p => p.status === 'Rejected').length,
  };

  return (
    <div className="bg-stone-50 min-h-full p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-stone-800 tracking-tight">Preference Review Board</h1>
          <p className="text-sm text-stone-500 font-medium mt-0.5">
            Approve faculty preferences — approved requests are prioritised in the allotment engine.
          </p>
        </div>
        <div className="flex items-center gap-2 text-stone-400">
          <Filter size={16} />
          <span className="text-xs font-bold uppercase tracking-widest">Filter</span>
        </div>
      </div>

      {/* Filter tabs & Bulk Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {['All', 'Pending', 'Approved', 'Rejected'].map(tab => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold border transition-all ${
                filter === tab
                  ? 'bg-orange-600 text-white border-orange-600 shadow-lg shadow-orange-600/20'
                  : 'bg-white text-stone-600 border-stone-200 hover:border-stone-300'
              }`}
            >
              {tab}
              <span className={`text-[10px] px-1.5 py-0.5 rounded font-black ${
                filter === tab ? 'bg-white/20 text-white' : 'bg-stone-100 text-stone-500'
              }`}>
                {counts[tab]}
              </span>
            </button>
          ))}
        </div>

        {counts.Pending > 0 && (
          <button
            onClick={handleApproveAll}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 shadow-lg shadow-emerald-600/20 text-sm font-black transition-all"
          >
            <CheckCircle size={18} />
            Approve All Pending
          </button>
        )}
      </div>

      {/* Board */}
      {loading ? (
        <div className="flex items-center justify-center h-48 text-stone-400">
          <div className="animate-spin w-8 h-8 border-2 border-orange-500 border-t-transparent rounded-full" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-2xl p-16 text-center">
          <BookOpen size={40} className="mx-auto text-stone-200 mb-4" />
          <p className="font-bold text-stone-400">No {filter.toLowerCase()} preferences found.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map(pref => (
            <div
              key={pref.id}
              className={`bg-white border rounded-2xl p-6 shadow-card transition-all ${
                pref.status === 'Approved' ? 'border-emerald-200/60' :
                pref.status === 'Rejected' ? 'border-red-100' :
                'border-stone-200/60 hover:border-orange-200'
              }`}
            >
              <div className="flex flex-col md:flex-row md:items-start gap-6">
                {/* Faculty info */}
                <div className="flex items-start gap-4 flex-1">
                  <div className="w-12 h-12 rounded-2xl bg-orange-50 border border-orange-100 flex items-center justify-center flex-shrink-0">
                    <span className="text-lg font-black text-orange-600">
                      {pref.faculty?.name?.charAt(0) || '?'}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <h3 className="font-black text-stone-800">{pref.faculty?.name}</h3>
                      <DesigTag designation={pref.faculty?.designation} />
                    </div>
                    <p className="text-xs text-stone-500 font-medium">{pref.faculty?.email}</p>

                    {/* Duty stats */}
                    <div className="flex gap-4 mt-2">
                      <div className="flex items-center gap-1.5 text-xs text-stone-400 font-medium">
                        <Briefcase size={12} className="text-amber-500" />
                        Standard Duties: <strong className="text-stone-600">{pref.faculty?.standard_duty_count ?? 0}</strong>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-stone-400 font-medium">
                        <User size={12} className="text-orange-500" />
                        Buffer Left: <strong className="text-stone-600">{pref.faculty?.buffer_duties ?? 4}</strong>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Exam info */}
                <div className="flex-1 border-l border-stone-100 pl-6">
                  <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-1">Exam Requested</p>
                  <p className="font-bold text-stone-800">{pref.exam?.subject?.name || 'Unknown Subject'}</p>
                  <div className="flex gap-3 mt-1">
                    <code className="text-xs bg-stone-100 text-stone-600 px-2 py-0.5 rounded font-mono">
                      {pref.exam?.subject?.code}
                    </code>
                    <span className="text-xs text-stone-400 font-medium">{pref.exam?.date}</span>
                    <span className="text-xs text-stone-400 font-medium">{pref.exam?.start_time?.slice(0,5)}</span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-col items-end gap-3 flex-shrink-0">
                  <StatusBadge status={pref.status} />

                  {pref.status === 'Pending' && (
                    <div className="flex gap-2">
                      <button
                        disabled={working === pref.id}
                        onClick={() => handleAction(pref.id, 'reject')}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-stone-100 text-stone-600 hover:bg-stone-200 border border-stone-200 text-sm font-bold transition-all disabled:opacity-40"
                      >
                        <XCircle size={15} />
                        Reject
                      </button>
                      <button
                        disabled={working === pref.id}
                        onClick={() => handleAction(pref.id, 'approve')}
                        className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-amber-500 text-white hover:bg-amber-600 shadow-md shadow-amber-500/20 text-sm font-bold transition-all disabled:opacity-40"
                      >
                        <CheckCircle size={15} />
                        Approve
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default PreferenceApprovalBoard;

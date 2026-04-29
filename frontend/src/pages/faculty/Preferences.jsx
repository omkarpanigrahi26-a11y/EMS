import { useState, useEffect } from 'react';
import api from '../../services/api';
import { toast } from 'react-toastify';
import { CheckSquare, AlertCircle, Clock, CheckCircle, XCircle } from 'lucide-react';

const StatusBadge = ({ status }) => {
  const styles = {
    Pending:  { cls: 'bg-amber-50 text-amber-700 border-amber-200', Icon: Clock },
    Approved: { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', Icon: CheckCircle },
    Rejected: { cls: 'bg-red-50 text-red-600 border-red-200', Icon: XCircle },
  };
  const { cls, Icon } = styles[status] || styles.Pending;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-black uppercase tracking-widest ${cls}`}>
      <Icon size={11} />
      {status}
    </span>
  );
};

const Preferences = () => {
  const [exams, setExams]           = useState([]);
  const [selectedExam, setSelectedExam] = useState('');
  const [loading, setLoading]       = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [myPrefs, setMyPrefs]       = useState([]);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch open preference window exams
      const windowRes = await api.get('/coordinator/preference-window');
      if (windowRes.success && windowRes.isOpen) {
        setExams(windowRes.exams || []);
      }

      // Fetch my previously submitted preferences
      const prefRes = await api.get('/notifications/preferences/my');
      if (prefRes.success) {
        setMyPrefs(prefRes.preferences || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedExam) return toast.error('Please select an exam');

    setSubmitting(true);
    try {
      const res = await api.post('/notifications/preferences', {
        examId: selectedExam,
        reason: "Preferred Slot"
      });
      if (res.success) {
        toast.success('Preference submitted and auto-approved!');
        setSelectedExam('');
        fetchData();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit preference');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-2 border-orange-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="bg-stone-50 min-h-full p-6 max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-black text-stone-800 tracking-tight">Duty Preferences</h1>
        <p className="text-sm text-stone-500 font-medium mt-0.5">
          Request preferred exam invigilation slots. Coordinator approval boosts your allocation priority.
        </p>
      </div>

      {/* Info banner */}
      <div className="flex items-start gap-4 bg-amber-50 border border-amber-200 rounded-2xl p-5">
        <AlertCircle size={20} className="text-amber-600 flex-shrink-0 mt-0.5" />
        <div className="text-sm text-amber-800">
          <p className="font-bold mb-1">How preferences work</p>
          <ul className="list-disc pl-4 space-y-1 font-medium">
            <li>Submit during the preference window only.</li>
            <li><strong>Approved</strong> preferences are assigned first by the allotment engine.</li>
            <li>Submission does not guarantee assignment — subject to workload quotas.</li>
          </ul>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Submit form */}
        <div className="bg-white border border-stone-200/60 rounded-2xl shadow-card p-6">
          <h2 className="font-black text-stone-800 mb-5 text-base">Submit a New Preference</h2>

          {exams.length === 0 ? (
            <div className="text-center py-10 text-stone-400">
              <CheckSquare size={36} className="mx-auto mb-3 opacity-30" />
              <p className="font-medium text-sm">Preference window is currently closed.</p>
              <p className="text-xs mt-1">Check back when the coordinator opens submissions.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Exam selector */}
              <div>
                <label className="block text-xs font-black text-stone-500 uppercase tracking-widest mb-2">
                  Select Exam
                </label>
                <select
                  value={selectedExam}
                  onChange={e => setSelectedExam(e.target.value)}
                  required
                  className="w-full border border-stone-200 rounded-xl px-4 py-2.5 text-sm text-stone-800 bg-white focus:outline-none focus:ring-4 focus:ring-orange-500/10 focus:border-orange-500 transition-all"
                >
                  <option value="" disabled>Choose an exam...</option>
                  {exams
                    .filter(e => {
                      // 1. Check if already preferred this exact exam
                      const hasThisExam = myPrefs.some(p => p.exam_id === e.id);
                      if (hasThisExam) return false;

                      // 2. Check if already preferred ANOTHER exam on the SAME DAY
                      const hasSameDay = myPrefs.some(p => p.exam?.date === e.date);
                      if (hasSameDay) return false;

                      return true;
                    })
                    .map(e => (
                      <option key={e.id} value={e.id}>
                        {e.subject?.code} — {e.subject?.name} · {e.date}
                      </option>
                    ))}
                </select>
              </div>


              <button
                type="submit"
                disabled={submitting}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-orange-600 text-white font-black text-sm hover:bg-orange-700 shadow-lg shadow-orange-600/20 transition-all disabled:opacity-50"
              >
                {submitting ? (
                  <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Submitting...</>
                ) : (
                  <><CheckSquare size={16} /> Submit Preference</>
                )}
              </button>
            </form>
          )}
        </div>

        {/* My submissions */}
        <div className="bg-white border border-stone-200/60 rounded-2xl shadow-card p-6">
          <h2 className="font-black text-stone-800 mb-5 text-base">My Submitted Preferences</h2>

          {myPrefs.length === 0 ? (
            <div className="text-center py-10 text-stone-400">
              <CheckSquare size={36} className="mx-auto mb-3 opacity-30" />
              <p className="font-medium text-sm">No preferences submitted yet.</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              {myPrefs.map(p => (
                <div key={p.id} className="p-4 bg-stone-50 border border-stone-100 rounded-xl">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-stone-800 text-sm truncate">
                        {p.exam?.subject?.name || 'Unknown'}
                      </p>
                      <div className="flex gap-2 mt-1 flex-wrap">
                        <code className="text-[10px] bg-white border border-stone-200 text-stone-500 px-1.5 py-0.5 rounded font-mono">
                          {p.exam?.subject?.code}
                        </code>
                        <span className="text-[11px] text-stone-400">{p.exam?.date}</span>
                      </div>
                    </div>
                    <StatusBadge status={p.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Preferences;

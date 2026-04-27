import { useState, useEffect } from 'react';
import api from '../../services/api';
import { handleError, handleSuccess, formatDate, formatTime } from '../../utils/helpers';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Loader from '../../components/common/Loader';
import { CheckSquare, AlertCircle } from 'lucide-react';

const Preferences = () => {
  const [exams, setExams] = useState([]);
  const [selectedExam, setSelectedExam] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [myPrefs, setMyPrefs] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [schedRes, prefRes] = await Promise.all([
          api.get('/schedules'),
          api.get('/notifications/preferences/my')
        ]);
        
        if (schedRes.success) {
          // Only show exams that are at least 2 days away for preference selection
          const futureExams = schedRes.exams.filter(e => {
            const examDate = new Date(e.date);
            const cutoff = new Date();
            cutoff.setDate(cutoff.getDate() + 2);
            return examDate > cutoff;
          });
          setExams(futureExams);
        }
        
        if (prefRes.success && prefRes.preferences) {
          setMyPrefs(prefRes.preferences);
        } else if (prefRes.success === false) {
           // fallback if route is just fetching all and we filter
           const allReq = await api.get('/notifications/preferences');
           if (allReq.success) {
              // we can't easily filter by user ID on frontend if not returned, so relying on backend endpoint or ignoring list for now
           }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedExam) return;

    try {
      setSubmitting(true);
      const res = await api.post('/notifications/preferences', { examId: selectedExam });
      if (res.success) {
        handleSuccess('Preference submitted successfully!');
        setSelectedExam('');
        // Refresh preferences list (simulated by reloading page for MVP or optimistic update)
        window.location.reload(); 
      }
    } catch (err) {
      handleError(err);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Loader fullScreen />;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Duty Preferences</h1>
          <p className="text-sm text-slate-500 mt-1">Submit invigilation requests for upcoming exams</p>
        </div>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex gap-3 text-amber-800">
        <AlertCircle className="shrink-0 mt-0.5" size={20} />
        <div className="text-sm">
          <p className="font-bold mb-1">Important Rules regarding Preferences:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Preferences must be submitted at least <strong>48 hours (2 days)</strong> prior to the exam date.</li>
            <li>Submitting a preference <strong>increases the likelihood</strong> of assignment but does not guarantee it.</li>
            <li>The smart allocation system will evaluate load limits, constraints, and total availability first.</li>
          </ul>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card title="Submit a New Preference" className="border-t-4 border-t-primary">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-slate-700">Select Upcoming Exam</label>
              <select
                className="select"
                value={selectedExam}
                onChange={(e) => setSelectedExam(e.target.value)}
                required
              >
                <option value="" disabled>Choose an exam...</option>
                {exams.map(e => (
                   <option key={e.id} value={e.id}>
                     {e.subject_code} - {formatDate(e.date)}
                   </option>
                ))}
              </select>
              {exams.length === 0 && (
                <p className="text-xs text-slate-500">No eligible exams available for preferences.</p>
              )}
            </div>

            <Button 
              type="submit" 
              className="w-full justify-center mt-2" 
              isLoading={submitting} 
              icon={CheckSquare}
              disabled={exams.length === 0}
            >
              Submit Preference
            </Button>
          </form>
        </Card>

        <Card title="Your Submitted Preferences">
          {myPrefs.length === 0 ? (
            <div className="text-center py-8 text-slate-500 text-sm">
              <CheckSquare className="mx-auto mb-3 opacity-30" size={32} />
              You haven't submitted any preferences yet.
            </div>
          ) : (
             <div className="space-y-3 max-h-64 overflow-y-auto pr-2 custom-scrollbar">
                {myPrefs.map(p => (
                   <div key={p.id} className="p-3 bg-slate-50 border border-slate-100 rounded-lg">
                      <div className="flex justify-between items-start">
                         <div>
                            <p className="font-bold text-slate-800">{p.exam?.subject?.name}</p>
                            <p className="text-xs font-mono text-slate-500">{p.exam?.subject?.code}</p>
                         </div>
                         <span className="badge badge-blue text-[10px]">
                           {formatDate(p.exam?.date)}
                         </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-2">
                        Submitted: {formatDate(p.submitted_at)}
                      </p>
                   </div>
                ))}
             </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default Preferences;

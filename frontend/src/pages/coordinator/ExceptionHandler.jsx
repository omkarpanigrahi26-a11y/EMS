import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { toast } from 'react-toastify';
import PhaseIndicator from '../../components/coordinator/PhaseIndicator';

const ExceptionHandler = () => {
  const [absences, setAbsences] = useState([]);
  const [makeups, setMakeups] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(false);
  const [selectedExamId, setSelectedExamId] = useState(null);
  const [formData, setFormData] = useState({ date: '', time: '', reason: '' });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [absRes, mkpRes] = await Promise.all([
        api.get('/coordinator/absent'),
        api.get('/coordinator/makeup/list')
      ]);
      if (absRes.success) setAbsences(absRes.records.filter(r => !r.makeup_exam_id)); // only pending
      if (mkpRes.success) setMakeups(mkpRes.makeups);
    } catch (err) {
      toast.error('Failed to load exception data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleScheduleMakeup = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/coordinator/makeup/create', {
        originalExamId: selectedExamId,
        scheduledDate: formData.date,
        startTime: formData.time,
        reason: formData.reason
      });
      if (res.success) {
        toast.success(`Makeup scheduled in ${res.roomAssigned || 'No Room'} with ${res.facultyAssigned || 'No Faculty'}`);
        setShowModal(false);
        fetchData();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to schedule makeup exam');
    }
  };

  // Group absences by exam
  const groupedAbsences = absences.reduce((acc, curr) => {
    if (!acc[curr.exam_id]) {
      acc[curr.exam_id] = { exam: curr.exam, students: [] };
    }
    acc[curr.exam_id].students.push(curr.student);
    return acc;
  }, {});

  return (
    <div className="bg-slate-50 min-h-full p-6 relative">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-800 mb-4">Exception Handling (Phase 4)</h1>
        <PhaseIndicator currentPhase={4} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Makeups Required */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h2 className="text-xl font-semibold mb-4 text-slate-800">Pending Valid Absences</h2>
          {Object.keys(groupedAbsences).length === 0 && !loading && (
            <p className="text-slate-500 text-sm">No pending absences requiring makeup exams.</p>
          )}
          <div className="space-y-4">
            {Object.values(groupedAbsences).map((group, idx) => (
              <div key={idx} className="p-4 rounded-xl border border-red-200 bg-red-50">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="font-bold text-red-600">{group.exam.subject?.name}</h3>
                    <p className="text-xs font-mono text-slate-500">{group.exam.date}</p>
                  </div>
                  <button 
                    onClick={() => {
                      setSelectedExamId(group.exam.id);
                      setFormData({ date: '', time: '', reason: '' });
                      setShowModal(true);
                    }}
                    className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-sm transition-colors"
                  >
                    Schedule Makeup
                  </button>
                </div>
                <div className="text-sm text-slate-700 bg-white border border-slate-200 p-2 rounded">
                  <span className="font-semibold">{group.students.length} students affected:</span>
                  <div className="mt-1 space-x-2">
                    {group.students.map(s => (
                      <span key={s.id} className="badge bg-slate-100 text-slate-700 border border-slate-200">
                        {s.roll_number}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Scheduled Makeups */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h2 className="text-xl font-semibold mb-4 text-slate-800">Scheduled Makeups</h2>
          <div className="space-y-4">
            {makeups.length === 0 && !loading && (
              <p className="text-slate-500 text-sm">No makeup exams scheduled yet.</p>
            )}
            {makeups.map(mkp => (
              <div key={mkp.id} className="p-4 rounded-xl border border-emerald-200 bg-emerald-50">
                <div className="flex justify-between">
                  <div>
                    <h3 className="font-bold text-emerald-700">{mkp.originalExam?.subject?.name} (Makeup)</h3>
                    <p className="text-sm mt-1 text-slate-600">
                      <span className="text-slate-500 mr-2">New Date:</span> 
                      {mkp.newExam?.date} @ {mkp.newExam?.start_time}
                    </p>
                  </div>
                  <span className="badge-green self-start px-3 py-1">Scheduled</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Modal Overlay */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-lg border border-slate-200 p-6 max-w-md w-full animate-slide-up">
            <h2 className="text-xl font-bold mb-4 text-slate-800">Schedule Makeup Exam</h2>
            <form onSubmit={handleScheduleMakeup} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">New Date</label>
                <input 
                  type="date" required 
                  className="input"
                  value={formData.date}
                  onChange={e => setFormData({ ...formData, date: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Start Time (HH:MM)</label>
                <input 
                  type="time" required 
                  className="input"
                  value={formData.time}
                  onChange={e => setFormData({ ...formData, time: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">Reason / Notes</label>
                <textarea 
                  className="input h-20"
                  value={formData.reason}
                  onChange={e => setFormData({ ...formData, reason: e.target.value })}
                />
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
                <button type="button" onClick={() => setShowModal(false)} className="text-slate-500 hover:text-slate-800 px-4 py-2">
                  Cancel
                </button>
                <button type="submit" className="btn-primary px-6">
                  Confirm & Allocate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExceptionHandler;

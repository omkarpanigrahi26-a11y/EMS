import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { toast } from 'react-toastify';
import { X, UserPlus, Search, Briefcase, Award } from 'lucide-react';

const ReplacementModal = ({ duty, onClose, onAssigned }) => {
  const [loading, setLoading] = useState(true);
  const [available, setAvailable] = useState([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (duty) fetchAvailable();
  }, [duty]);

  const fetchAvailable = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/allocation/replacements?examId=${duty.exam_id}`);
      if (res.success) setAvailable(res.available || []);
    } catch (err) {
      toast.error('Failed to load available faculty');
    } finally {
      setLoading(false);
    }
  };

  const handleAssign = async (facultyId) => {
    setBusy(true);
    try {
      const res = await api.post('/allocation/assign-replacement', {
        originalDutyId: duty.id,
        replacementFacultyId: facultyId
      });
      if (res.success) {
        toast.success(res.message);
        onAssigned();
        onClose();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Assignment failed');
    } finally {
      setBusy(false);
    }
  };

  if (!duty) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 backdrop-blur-sm">
      <div className="bg-white w-full max-w-2xl rounded-[2.5rem] shadow-2xl border border-stone-200 overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="px-8 py-6 border-b border-stone-100 flex items-center justify-between bg-stone-50/50">
          <div>
            <h2 className="text-xl font-black text-stone-800 tracking-tight flex items-center gap-2">
              <UserPlus className="text-orange-600" size={24} />
              Find Replacement
            </h2>
            <p className="text-xs text-stone-400 font-bold uppercase tracking-widest mt-0.5">
              Duty: {duty.subject_name || duty.exam?.subject?.name}
            </p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-stone-100 rounded-xl transition-colors text-stone-400">
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-8">
          <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4 flex items-start gap-3 mb-6">
            <Award className="text-amber-600 flex-shrink-0 mt-0.5" size={18} />
            <p className="text-xs text-amber-800 font-medium leading-relaxed">
              Replacement faculty will be drawn from the <strong>Buffer Pool</strong>. They will earn <strong>1 Buffer Credit</strong>, reducing their duty quota in the next exam cycle.
            </p>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 animate-pulse">
              <div className="w-12 h-12 bg-stone-100 rounded-full mb-4" />
              <div className="h-4 w-48 bg-stone-100 rounded-lg" />
            </div>
          ) : available.length === 0 ? (
            <div className="text-center py-20 border-2 border-dashed border-stone-100 rounded-3xl">
               <Search size={32} className="mx-auto text-stone-200 mb-3" />
               <p className="text-stone-400 font-bold">No eligible faculty found for this slot.</p>
               <p className="text-[10px] text-stone-300 uppercase font-black tracking-widest mt-1">Try manual override instead.</p>
            </div>
          ) : (
            <div className="grid gap-3">
              {available.map(faculty => (
                <div key={faculty.id} className="group bg-white border border-stone-200 rounded-2xl p-4 flex items-center justify-between hover:border-orange-200 hover:shadow-md hover:shadow-orange-500/5 transition-all">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-stone-50 flex items-center justify-center text-stone-400 group-hover:bg-orange-50 group-hover:text-orange-600 transition-colors">
                      <Briefcase size={18} />
                    </div>
                    <div>
                      <p className="font-bold text-stone-800">{faculty.name}</p>
                      <p className="text-[10px] text-stone-400 font-black uppercase tracking-widest">
                        {faculty.designation} • {faculty.department}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="text-right">
                      <p className="text-sm font-black text-emerald-600">{faculty.buffer_duties}</p>
                      <p className="text-[9px] text-stone-400 font-black uppercase tracking-widest">Pool Left</p>
                    </div>
                    <button
                      onClick={() => handleAssign(faculty.id)}
                      disabled={busy}
                      className="px-4 py-2 rounded-xl bg-stone-900 text-white text-xs font-black uppercase tracking-widest hover:bg-orange-600 transition-all disabled:opacity-50"
                    >
                      Assign
                    </button>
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

export default ReplacementModal;

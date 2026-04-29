/**
 * AllocationBoard.jsx — Coordinator Phase 3
 * ───────────────────────────────────────────
 * Main control panel for the exam allocation workflow.
 * Renders the sequence engine trigger (AllotmentResultsBoard v3)
 * at the top, followed by the per-exam pipeline showing existing
 * allocations and publish controls.
 *
 * Theme: Organic Academic (bg-stone-50, white cards, orange/amber accents)
 */

import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { toast } from 'react-toastify';
import PhaseIndicator from '../../components/coordinator/PhaseIndicator';
import AllocationDnDBoard from '../../components/coordinator/AllocationDnDBoard';
import AllotmentResultsBoard from '../../components/coordinator/AllotmentResultsBoard';
import ReplacementModal from '../../components/coordinator/ReplacementModal';
import {
  Check, Send, AlertCircle, Calendar, BookOpen,
  Users, RefreshCw, ChevronRight, Bell
} from 'lucide-react';
import { formatDate, formatTime } from '../../utils/helpers';

// ── Exam pipeline card ─────────────────────────────────────────
const ExamPipelineCard = ({ exam, onPublish, onReAllocate, onSendReminders, onFindReplacement, busy }) => {
  const hasAllocation = exam.allocations?.length > 0;
  const isPublished   = exam.allocation_published;
  const [dndOpen, setDndOpen] = useState(false);

  return (
    <div className={`bg-white rounded-2xl border shadow-card transition-all ${
      isPublished ? 'border-emerald-200/60' : 'border-stone-200/60'
    }`}>
      {/* Card header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-6 py-5 border-b border-stone-100">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-orange-50 border border-orange-100 flex items-center justify-center flex-shrink-0">
            <BookOpen size={20} className="text-orange-600" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-black text-stone-800 text-base">{exam.subject?.name}</h2>
              {isPublished && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-widest bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <Check size={10} /> Published
                </span>
              )}
              {!hasAllocation && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-widest bg-amber-50 text-amber-700 border border-amber-200">
                  <AlertCircle size={10} /> Not Allocated
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-3 mt-1 text-xs text-stone-400 font-medium">
              <span className="flex items-center gap-1">
                <Calendar size={12} /> {formatDate(exam.date)}
              </span>
              <span className="flex items-center gap-1">
                <ChevronRight size={12} /> {formatTime(exam.start_time)} – {formatTime(exam.end_time)}
              </span>
              <code className="bg-stone-100 px-1.5 py-0.5 rounded font-mono">{exam.subject_id}</code>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {hasAllocation && !isPublished && (
            <button
              onClick={() => setDndOpen(o => !o)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-stone-200 text-stone-600 text-sm font-bold hover:bg-stone-50 transition-all"
            >
              <Users size={15} />
              {dndOpen ? 'Close' : 'Review'}
            </button>
          )}

          {!isPublished && hasAllocation && (
            <button
              onClick={() => onPublish(exam.id)}
              disabled={busy}
              className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-amber-500 text-white text-sm font-black hover:bg-amber-600 shadow-md shadow-amber-500/20 transition-all disabled:opacity-50"
            >
              <Send size={15} /> Publish
            </button>
          )}
          {isPublished && (
            <button
              onClick={() => onSendReminders(exam.id)}
              disabled={busy}
              className="p-2.5 rounded-xl border border-emerald-200 text-emerald-600 hover:bg-emerald-50 transition-all shadow-sm shadow-emerald-600/5 disabled:opacity-50"
              title="Send Reminders for this Exam"
            >
              <Bell size={18} />
            </button>
          )}
        </div>
      </div>

      {/* Stats strip */}
      {hasAllocation && (
        <div className="px-6 py-4 flex flex-wrap gap-x-6 gap-y-3 text-sm border-t border-stone-50 bg-stone-50/20">
          <div className="flex items-center gap-1.5 text-stone-600 font-medium">
            <Users size={15} className="text-orange-500" />
            <strong>{exam.allocations.length}</strong> faculty assigned
          </div>
          
          <div className="flex-1 flex flex-col gap-2 min-w-[200px]">
            {/* Primaries */}
            <div className="flex flex-wrap gap-2 items-center">
              <span className="text-[10px] font-black text-stone-400 uppercase tracking-tighter mr-1">Primary:</span>
              {exam.allocations.filter(a => a.role_type !== 'Reliever').map((a, i) => (
                <span key={i} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border bg-white text-stone-700 border-stone-200 shadow-sm">
                  {a.faculty?.name}
                </span>
              ))}
              {exam.allocations.filter(a => a.role_type !== 'Reliever').length === 0 && (
                <span className="text-[10px] text-stone-300 font-bold italic">None</span>
              )}
            </div>
            
            {/* Relievers */}
            <div className="flex flex-wrap gap-2 items-center">
              <span className="text-[10px] font-black text-amber-500 uppercase tracking-tighter mr-1">Reliever:</span>
              {exam.allocations.filter(a => a.role_type === 'Reliever').map((a, i) => (
                <span key={i} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border bg-amber-50 text-amber-700 border-amber-200 shadow-sm">
                  {a.faculty?.name}
                </span>
              ))}
              {exam.allocations.filter(a => a.role_type === 'Reliever').length === 0 && (
                <span className="text-[10px] text-stone-300 font-bold italic">None</span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-4 text-[11px] font-black uppercase tracking-widest text-stone-400">
            <span>Primary: {exam.allocations.filter(a => a.role_type !== 'Reliever').length}</span>
            <span>Relievers: {exam.allocations.filter(a => a.role_type === 'Reliever').length}</span>
            {exam.allocations.some(a => a.status === 'absent') && (
              <button 
                onClick={() => onFindReplacement(exam.allocations.find(a => a.status === 'absent'))}
                className="flex items-center gap-1 text-red-600 font-bold hover:bg-red-50 px-2 py-1 rounded-lg transition-all border border-red-100"
              >
                <AlertCircle size={10} /> Needs Replacement
              </button>
            )}
            {exam.allocations.some(a => a.is_buffer_assignment && a.status === 'assigned') && (
              <span className="flex items-center gap-1 text-emerald-600 font-bold">
                <Check size={10} /> Buffer Assigned
              </span>
            )}
          </div>
        </div>
      )}

      {/* DnD Board (collapsible) */}
      {dndOpen && hasAllocation && (
        <div className="px-6 pb-6">
          <div className="bg-stone-50 rounded-xl border border-stone-100 p-4">
            <p className="text-xs text-stone-400 font-bold mb-3 uppercase tracking-widest">
              Drag to reassign faculty before publishing
            </p>
            <AllocationDnDBoard allocations={exam.allocations} onUpdate={() => {}} />
          </div>
        </div>
      )}

      {/* Empty state */}
      {!hasAllocation && (
        <div className="px-6 py-8 text-center text-stone-400">
          <p className="text-sm font-medium">Run the Sequence Engine above to allocate this exam.</p>
        </div>
      )}
    </div>
  );
};


// ═══════════════════════════════════════════════════════════════
// ALLOCATION BOARD PAGE
// ═══════════════════════════════════════════════════════════════
const AllocationBoard = () => {
  const [exams,   setExams]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy,    setBusy]    = useState(false);
  const [replacementDuty, setReplacementDuty] = useState(null);

  const fetchAllocations = async () => {
    setLoading(true);
    try {
      const res = await api.get('/coordinator/allocation/summary');
      if (res.success) setExams(res.exams || []);
    } catch (err) {
      toast.error('Failed to load allocation summary');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAllocations(); }, []);

  const publishAllocation = async (examId) => {
    setBusy(true);
    try {
      const res = await api.post(`/coordinator/allocation/publish/${examId}`);
      if (res.success) {
        toast.success('Allocation published — faculty notified!');
        fetchAllocations();
      }
    } catch (err) {
      toast.error('Failed to publish allocation.');
    } finally {
      setBusy(false);
    }
  };

  const handleSendReminders = async (examId = null) => {
    setBusy(true);
    try {
      const res = await api.post('/allocation/send-reminders', { examId });
      if (res.success) {
        toast.success(res.message);
      }
    } catch (err) {
      toast.error('Failed to send reminders.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-stone-50 min-h-full p-6 space-y-8">

      {/* Page header */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
        <div>
          <h1 className="text-2xl font-black text-stone-800 tracking-tight">Allocation Engine</h1>
          <p className="text-sm text-stone-500 font-medium mt-0.5">
            Phase 3 — Run the sequence-driven engine, review per-room assignments, then publish.
          </p>
          <div className="mt-4">
            <PhaseIndicator currentPhase={3} />
          </div>
        </div>

        <button
          onClick={handleSendReminders}
          disabled={busy || loading}
          className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-emerald-600 text-white text-sm font-black hover:bg-emerald-700 shadow-lg shadow-emerald-600/20 transition-all disabled:opacity-50 active:scale-95 self-start md:self-auto"
        >
          <Bell size={18} />
          Send Reminder Emails
        </button>
      </div>

      {/* ── ENGINE TRIGGER BLOCK ──────────────────────────── */}
      <AllotmentResultsBoard onComplete={fetchAllocations} />

      {/* ── EXAM PIPELINE ─────────────────────────────────── */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-black text-stone-700 text-base uppercase tracking-widest text-sm">
            Exam Pipeline
          </h2>
          <button
            onClick={fetchAllocations}
            disabled={loading}
            className="flex items-center gap-1.5 text-sm font-bold text-stone-500 hover:text-stone-800 transition-colors"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-48">
            <div className="animate-spin w-8 h-8 border-2 border-orange-500 border-t-transparent rounded-full" />
          </div>
        ) : exams.length === 0 ? (
          <div className="bg-white border border-dashed border-stone-300 rounded-2xl text-center py-16 shadow-card">
            <Calendar size={40} className="mx-auto text-stone-200 mb-4" />
            <p className="font-bold text-stone-400 text-lg">No exams scheduled</p>
            <p className="text-sm text-stone-400 mt-1">Go to Data Ingestion to upload your exam CSV first.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {exams.map(exam => (
              <ExamPipelineCard
                key={exam.id}
                exam={exam}
                onPublish={publishAllocation}
                onSendReminders={(id) => handleSendReminders(id)}
                onFindReplacement={(duty) => setReplacementDuty(duty)}
                busy={busy}
              />
            ))}
          </div>
        )}
      </div>

      <ReplacementModal 
        duty={replacementDuty}
        onClose={() => setReplacementDuty(null)}
        onAssigned={fetchAllocations}
      />
    </div>
  );
};

export default AllocationBoard;

/**
 * Faculty Duty Roster
 * ────────────────────
 * Fetches real DutyAllocation rows (with classroom_id → room code)
 * and shows each assignment with:
 *  – Exact room code (e.g. N-510)
 *  – Role type: Primary Invigilator or Reliever
 *  – Buffer badge when is_buffer_assignment = true
 *  – Timeline filter: upcoming / past / all
 *
 * Theme: Organic Academic (stone-50, white cards, orange/amber accents)
 */

import { useState, useEffect } from 'react';
import api from '../../services/api';
import { formatDate, formatTime } from '../../utils/helpers';
import {
  Briefcase, Calendar, MapPin, Clock, Zap,
  AlertTriangle, CheckCircle, ChevronRight, Star, Filter,
  MessageSquare, X, AlertOctagon
} from 'lucide-react';
import { toast } from 'react-toastify';

// ── Role type badge ────────────────────────────────────────────
const RoleBadge = ({ roleType, isBuffer }) => {
  if (roleType === 'Reliever') {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-[11px] font-black uppercase tracking-widest bg-amber-50 text-amber-700 border border-amber-200">
        <Zap size={11} className="fill-amber-400" /> Reliever
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-[11px] font-black uppercase tracking-widest bg-stone-100 text-stone-600 border border-stone-200">
      <CheckCircle size={11} /> Primary
    </span>
  );
};

const BufferBadge = () => (
  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-widest bg-orange-50 text-orange-700 border border-orange-200">
    <AlertTriangle size={10} /> Buffer
  </span>
);

const ExceptionBadge = ({ status }) => (
  <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-[11px] font-black uppercase tracking-widest border ${
    status === 'Approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
    status === 'Rejected' ? 'bg-red-50 text-red-700 border-red-200' :
                            'bg-amber-50 text-amber-600 border-amber-200'
  }`}>
    <MessageSquare size={11} /> 
    {status === 'Pending' ? 'Exception Pending' : `Exception ${status}`}
  </span>
);

// ── Single duty card ──────────────────────────────────────────
const DutyCard = ({ duty, onReportException }) => {
  const exam     = duty.exam;
  const room     = duty.classroom;
  const isPast   = exam?.date && new Date(exam.date) < new Date(new Date().setHours(0,0,0,0));
  const isBuffer = duty.is_buffer_assignment;

  return (
    <div className={`bg-white border rounded-2xl p-6 shadow-card transition-all hover:border-orange-200 group relative overflow-hidden
      ${isPast ? 'opacity-70 border-stone-100' : 'border-stone-200/60'}
      ${isBuffer ? 'border-l-4 border-l-orange-400' : 'border-l-4 border-l-stone-200 group-hover:border-l-orange-300'}
    `}>
      {/* Published glow dot */}
      {!isPast && (
        <span className="absolute top-4 right-4 w-2 h-2 rounded-full bg-emerald-400 animate-pulse" title="Active duty" />
      )}

      <div className="flex flex-col md:flex-row md:items-start gap-5">
        {/* Date block */}
        <div className="flex flex-col items-center justify-center w-20 h-20 bg-orange-50 border border-orange-100 rounded-2xl flex-shrink-0">
          <span className="text-xs font-black text-orange-400 uppercase tracking-widest">
            {exam?.date ? new Date(exam.date).toLocaleString('default', { month: 'short' }) : '—'}
          </span>
          <span className="text-3xl font-black text-orange-600 leading-none">
            {exam?.date ? new Date(exam.date).getDate() : '—'}
          </span>
          <span className="text-[10px] font-bold text-orange-300">
            {exam?.date ? new Date(exam.date).getFullYear() : ''}
          </span>
        </div>

        {/* Main info */}
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <RoleBadge roleType={duty.role_type} />
            {isBuffer && <BufferBadge />}
            {duty.exception && <ExceptionBadge status={duty.exception.status} />}
            {duty.is_preference_approved && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-widest bg-emerald-50 text-emerald-700 border border-emerald-200">
                <Star size={10} /> Preference
              </span>
            )}
          </div>

          <h3 className="font-black text-stone-800 text-lg leading-tight truncate">
            {exam?.subject?.name || 'Examination'}
          </h3>
          <code className="text-xs text-stone-400 font-mono">{exam?.subject?.code}</code>

          {/* Meta row */}
          <div className="flex flex-wrap gap-4 mt-3 text-sm font-medium">
            <div className="flex items-center gap-1.5 text-stone-500">
              <Clock size={14} className="text-stone-400" />
              {formatTime(exam?.start_time)} – {formatTime(exam?.end_time)}
            </div>

            {/* Room code — the key field */}
            <div className="flex items-center gap-1.5">
              <MapPin size={14} className={room ? 'text-orange-500' : 'text-stone-300'} />
              {room ? (
                <div className="flex items-center gap-1.5">
                  <code className="font-mono font-black text-stone-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-lg text-xs">
                    {room.raw_code}
                  </code>
                  <span className="text-xs text-stone-400">{room.block_name}</span>
                </div>
              ) : (
                <span className="text-stone-400 italic text-xs">
                  {duty.role_type === 'Reliever' ? 'Floating — no fixed room' : 'Room TBD'}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Status chip */}
        <div className="flex flex-col items-end gap-2 flex-shrink-0">
          <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-black uppercase tracking-widest border ${
            duty.status === 'confirmed' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
            duty.status === 'absent'    ? 'bg-red-50 text-red-600 border-red-200' :
                                          'bg-stone-50 text-stone-500 border-stone-200'
          }`}>
            <ChevronRight size={12} />
            {duty.status}
          </span>
          {isBuffer && (
            <p className="text-[10px] text-orange-400 font-bold text-right leading-tight">
              Emergency<br />assignment
            </p>
          )}
          
          {!isPast && !duty.exception && (
            <button
              onClick={() => onReportException(duty)}
              className="mt-2 flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest text-stone-400 hover:text-red-500 transition-colors"
            >
              <AlertOctagon size={12} />
              Report Exception
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

// ── Exception Modal ──────────────────────────────────────────
const ExceptionModal = ({ duty, onClose, onSubmit, busy }) => {
  const [reason, setReason] = useState('');

  if (!duty) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 backdrop-blur-sm">
      <div className="bg-white rounded-3xl shadow-2xl border border-stone-200 w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="px-6 py-5 border-b border-stone-100 flex items-center justify-between bg-stone-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-100 flex items-center justify-center text-red-600">
              <AlertOctagon size={20} />
            </div>
            <div>
              <h3 className="font-black text-stone-800 tracking-tight">Report Exception</h3>
              <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest mt-0.5">Duty: {duty.exam?.subject?.code}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-stone-400 hover:text-stone-600 transition-colors">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); onSubmit(duty.id, reason); }} className="p-6 space-y-4">
          <div className="bg-amber-50 border border-amber-100 rounded-xl p-4 flex items-start gap-3">
            <AlertTriangle size={18} className="text-amber-600 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-amber-800 font-medium leading-relaxed">
              Submit this exception if you are unable to perform this duty. Your request will be sent to the <strong>HOD / Dean</strong> for review.
            </p>
          </div>

          <div>
            <label className="block text-[11px] font-black text-stone-400 uppercase tracking-widest mb-2 ml-1">
              Reason for Exception
            </label>
            <textarea
              required
              rows={4}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full rounded-xl border-stone-200 focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 transition-all text-sm font-medium p-4"
              placeholder="Please provide a valid reason (medical, overlap, etc.)"
            />
          </div>

          <button
            type="submit"
            disabled={busy || !reason.trim()}
            className="w-full py-3.5 rounded-xl bg-stone-800 text-white font-black text-sm uppercase tracking-widest hover:bg-black shadow-lg shadow-stone-800/20 transition-all disabled:opacity-50 active:scale-95"
          >
            {busy ? 'Submitting...' : 'Submit to HOD'}
          </button>
        </form>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// MAIN PAGE COMPONENT
// ═══════════════════════════════════════════════════════════════
const Duties = () => {
  const [duties,  setDuties]  = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter,  setFilter]  = useState('upcoming');
  const [activeTab, setActiveTab] = useState('duties'); // 'duties' | 'exceptions'
  const [busy,    setBusy]    = useState(false);
  const [selectedDuty, setSelectedDuty] = useState(null);

  const fetchDuties = async () => {
    try {
      const res = await api.get('/allocation/faculty/me');
      if (res.success) setDuties(res.duties || []);
    } catch (err) {
      console.error('[Duties] fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDuties();
  }, []);

  const handleReportException = async (dutyId, reason) => {
    setBusy(true);
    try {
      const res = await api.post('/allocation/report-exception', { dutyId, reason });
      if (res.success) {
        toast.success('Exception reported successfully');
        setSelectedDuty(null);
        fetchDuties();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to report exception');
    } finally {
      setBusy(false);
    }
  };

  const today = new Date(); today.setHours(0,0,0,0);

  const filtered = (duties || []).filter(d => {
    if (!d.exam) return false;
    const examDate = new Date(d.exam.date);
    if (filter === 'upcoming') return examDate >= today;
    if (filter === 'past')     return examDate <  today;
    return true;
  });

  // Aggregate stats for the header strip
  const primaryCount  = duties.filter(d => d.role_type !== 'Reliever').length;
  const relieveCount  = duties.filter(d => d.role_type === 'Reliever').length;
  const bufferCount   = duties.filter(d => d.is_buffer_assignment).length;
  const upcomingCount = duties.filter(d => d.exam && new Date(d.exam.date) >= today).length;

  return (
    <div className="bg-stone-50 min-h-full p-6 max-w-5xl mx-auto space-y-6">

      {/* Page header */}
      <div>
        <h1 className="text-2xl font-black text-stone-800 tracking-tight flex items-center gap-3">
          <Briefcase size={24} className="text-orange-600" />
          My Duty Roster
        </h1>
        <p className="text-sm text-stone-500 font-medium mt-0.5">
          Your assigned exam invigilation duties, including room codes and role types.
        </p>
      </div>

      {/* Stats strip */}
      {!loading && duties.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'Upcoming',   value: upcomingCount, icon: Calendar,      accent: true },
            { label: 'Primary',    value: primaryCount,  icon: CheckCircle,   accent: false },
            { label: 'Reliever',   value: relieveCount,  icon: Zap,           accent: false },
            { label: 'Buffer Used',value: bufferCount,   icon: AlertTriangle, accent: bufferCount > 0 },
          ].map(({ label, value, icon: Icon, accent }) => (
            <div key={label} className="bg-white border border-stone-200/60 rounded-2xl p-4 shadow-card flex items-center gap-4">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center border flex-shrink-0 ${accent ? 'bg-orange-50 border-orange-100' : 'bg-stone-50 border-stone-100'}`}>
                <Icon size={18} className={accent ? 'text-orange-500' : 'text-stone-400'} />
              </div>
              <div>
                <p className="text-2xl font-black text-stone-800">{value}</p>
                <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">{label}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tabs System */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 bg-stone-100 p-1.5 rounded-2xl border border-stone-200 w-fit">
          <button
            onClick={() => setActiveTab('duties')}
            className={`px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
              activeTab === 'duties' ? 'bg-white text-stone-800 shadow-sm border border-stone-200/50' : 'text-stone-400 hover:text-stone-600'
            }`}
          >
            My Duties
          </button>
          <button
            onClick={() => setActiveTab('exceptions')}
            className={`px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
              activeTab === 'exceptions' ? 'bg-white text-stone-800 shadow-sm border border-stone-200/50' : 'text-stone-400 hover:text-stone-600'
            }`}
          >
            Exceptions
          </button>
        </div>

        {activeTab === 'duties' && (
          <div className="flex items-center gap-2">
            {[
              { key: 'upcoming', label: 'Upcoming' },
              { key: 'past',     label: 'Past' },
              { key: 'all',      label: 'All' },
            ].map(tab => (
              <button
                key={tab.key}
                onClick={() => setFilter(tab.key)}
                className={`px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                  filter === tab.key
                    ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/20'
                    : 'text-stone-400 hover:text-stone-600'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {activeTab === 'duties' ? (
        <>
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin w-8 h-8 border-2 border-orange-500 border-t-transparent rounded-full" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-2xl p-16 text-center shadow-card">
              <Briefcase size={40} className="mx-auto text-stone-200 mb-4" />
              <p className="font-bold text-stone-400 text-lg">No duties found</p>
              <p className="text-sm text-stone-400 mt-1">
                {filter === 'upcoming'
                  ? 'No upcoming duties assigned yet. Check back after the coordinator publishes allocations.'
                  : 'No records match this filter.'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filtered.map(duty => (
                <DutyCard 
                  key={duty.id} 
                  duty={duty} 
                  onReportException={(d) => setSelectedDuty(d)}
                />
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="space-y-4">
          <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4 flex items-start gap-3 mb-6">
            <AlertTriangle size={18} className="text-amber-600 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-amber-800 font-medium leading-relaxed">
              Below are your reported exceptions. You can submit an exception for a specific duty by clicking <strong>"Report Exception"</strong> on any duty card in the <strong>My Duties</strong> tab.
            </p>
          </div>

          {duties.filter(d => d.exception).length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-[2.5rem] p-20 flex flex-col items-center justify-center text-center shadow-card">
              <div className="w-20 h-20 bg-stone-50 rounded-3xl flex items-center justify-center text-stone-200 mb-6 border border-stone-100">
                <MessageSquare size={32} />
              </div>
              <h3 className="text-xl font-black text-stone-800 tracking-tight mb-2">No exceptions reported</h3>
              <p className="text-stone-400 text-sm font-medium max-w-xs mx-auto">
                Any duty-related exceptions you submit will appear here for tracking.
              </p>
            </div>
          ) : (
            duties.filter(d => d.exception).map(duty => (
              <div key={duty.exception.id} className="bg-white border border-stone-200 rounded-[2rem] p-6 shadow-card hover:border-stone-300 transition-all group">
                <div className="flex items-start justify-between">
                  <div className="flex gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-stone-50 border border-stone-100 flex items-center justify-center text-stone-400 group-hover:bg-amber-50 group-hover:border-amber-100 group-hover:text-amber-600 transition-all">
                      <AlertOctagon size={24} />
                    </div>
                    <div>
                      <div className="flex items-center gap-3 mb-1">
                        <h4 className="font-black text-stone-800 text-lg tracking-tight">
                          {duty.exam?.subject?.name || 'Unknown Exam'}
                        </h4>
                        <ExceptionBadge status={duty.exception.status} />
                      </div>
                      <div className="flex items-center gap-4 text-stone-400">
                         <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest">
                            <Calendar size={12} /> {formatDate(duty.exam?.date)}
                         </div>
                         <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest">
                            <Clock size={12} /> {duty.exam?.start_time}
                         </div>
                      </div>
                      <div className="mt-4 bg-stone-50 rounded-xl p-4 border border-stone-100">
                        <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-1">Your Reason</p>
                        <p className="text-sm text-stone-600 font-medium italic">"{duty.exception.reason}"</p>
                        {duty.exception.hod_remarks && (
                          <div className="mt-3 pt-3 border-t border-stone-200">
                            <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-1">HOD Remarks</p>
                            <p className="text-sm text-emerald-700 font-bold">{duty.exception.hod_remarks}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      <ExceptionModal 
        duty={selectedDuty} 
        onClose={() => setSelectedDuty(null)}
        onSubmit={handleReportException}
        busy={busy}
      />
    </div>
  );
};

export default Duties;

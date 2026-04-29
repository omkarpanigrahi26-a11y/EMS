/**
 * AllotmentResultsBoard.jsx
 * ─────────────────────────
 * Coordinator-facing component for the Sequence Allocation Engine (v3).
 *
 * Shows:
 *  – Trigger button for the engine
 *  – Summary strip (rooms, primary, relievers, buffer used)
 *  – Per-room breakdown table with actual room codes (e.g. N-510)
 *  – Reliever panel below the room table
 *  – Amber "Reliever" badge | Terracotta "Buffer" badge | Green "Pref" badge
 *
 * Theme: Organic Academic — stone-50 bg, white cards, orange/amber accents
 */

import React, { useState } from 'react';
import api from '../../services/api';
import { toast } from 'react-toastify';
import {
  Cpu, ShieldCheck, Users, AlertTriangle, Zap,
  RefreshCw, CheckCircle, MapPin, Star, ChevronDown, ChevronUp
} from 'lucide-react';

// ── Small reusable badge components ───────────────────────────
const RoleTypeBadge = ({ roleType }) =>
  roleType === 'Reliever' ? (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-widest bg-amber-50 text-amber-700 border border-amber-200">
      <Zap size={10} className="fill-amber-500" /> Reliever
    </span>
  ) : (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-widest bg-stone-100 text-stone-500 border border-stone-200">
      Primary
    </span>
  );

const BufferBadge = () => (
  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-widest bg-orange-50 text-orange-700 border border-orange-200">
    <AlertTriangle size={10} /> Buffer
  </span>
);

const PrefBadge = () => (
  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-widest bg-emerald-50 text-emerald-700 border border-emerald-200">
    <Star size={10} /> Pref
  </span>
);

const DesigPill = ({ designation }) => {
  const map = {
    'Associate Professor': 'bg-stone-800 text-white',
    'Assistant Professor': 'bg-stone-500 text-white',
    'Professor':           'bg-stone-200 text-stone-700',
  };
  return (
    <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${map[designation] || 'bg-stone-100 text-stone-400'}`}>
      {designation}
    </span>
  );
};

// ── Top summary card ──────────────────────────────────────────
const SumCard = ({ icon: Icon, label, value, accent = false }) => (
  <div className="flex items-center gap-4 bg-white border border-stone-200/60 rounded-2xl p-5 shadow-card">
    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center border flex-shrink-0 ${accent ? 'bg-orange-50 border-orange-100' : 'bg-stone-50 border-stone-100'}`}>
      <Icon size={22} className={accent ? 'text-orange-600' : 'text-stone-500'} />
    </div>
    <div>
      <p className="text-3xl font-black text-stone-800">{value}</p>
      <p className="text-[11px] font-bold text-stone-400 uppercase tracking-widest mt-0.5">{label}</p>
    </div>
  </div>
);

// ── Per-room row (collapsible) ────────────────────────────────
const RoomRow = ({ room }) => {
  const [expanded, setExpanded] = useState(false);
  const hasBuffer = room.assigned?.some(a => a.from_buffer);

  return (
    <>
      <tr
        onClick={() => setExpanded(e => !e)}
        className={`cursor-pointer transition-colors hover:bg-stone-50/60 ${hasBuffer ? 'bg-orange-50/20' : ''}`}
      >
        {/* Room code with density badge */}
        <td className="px-6 py-4">
          <div className="flex items-center gap-2">
            <MapPin size={15} className="text-orange-500 flex-shrink-0" />
            <code className="font-mono font-black text-stone-800 text-sm">{room.room_code}</code>
            {room.is_density_room && (
              <span className="text-[10px] bg-red-50 text-red-600 border border-red-200 px-1.5 py-0.5 rounded font-black uppercase">2-bench</span>
            )}
          </div>
          <p className="text-xs text-stone-400 font-medium pl-5 mt-0.5">{room.block_name}</p>
        </td>

        {/* Student count + invigilator need */}
        <td className="px-6 py-4 text-center">
          <p className="font-black text-stone-800">{room.student_count}</p>
          <p className="text-[10px] text-stone-400 font-medium">{room.invigilators_needed} needed</p>
        </td>

        {/* Assigned faculty (compact) */}
        <td className="px-6 py-4">
          <div className="flex flex-wrap gap-1.5">
            {room.assigned?.map((a, i) => (
              <span key={i} className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border ${
                a.from_buffer
                  ? 'bg-orange-50 text-orange-700 border-orange-200'
                  : 'bg-stone-50 text-stone-700 border-stone-200'
              }`}>
                {a.from_buffer && <AlertTriangle size={11} className="text-orange-500" />}
                {a.is_preference_approved && <Star size={11} className="text-emerald-500" />}
                {a.name}
              </span>
            ))}
            {(!room.assigned || room.assigned.length === 0) && (
              <span className="text-xs text-red-500 font-bold">Unassigned!</span>
            )}
          </div>
        </td>

        {/* Expand toggle */}
        <td className="px-6 py-4 text-stone-400 text-right">
          {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </td>
      </tr>

      {/* Expanded detail rows */}
      {expanded && room.assigned?.map((a, i) => (
        <tr key={`detail-${i}`} className="bg-stone-50/40 border-b border-stone-100">
          <td colSpan={4} className="px-10 py-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-3 flex-1">
                <div className="w-8 h-8 rounded-xl bg-orange-50 border border-orange-100 flex items-center justify-center text-sm font-black text-orange-600 flex-shrink-0">
                  {a.name?.charAt(0)}
                </div>
                <div>
                  <p className="font-bold text-stone-800 text-sm">{a.name}</p>
                  <DesigPill designation={a.designation} />
                </div>
              </div>
              <div className="flex gap-2 flex-wrap">
                <RoleTypeBadge roleType={a.role_type} />
                {a.from_buffer && <BufferBadge />}
                {a.is_preference_approved && <PrefBadge />}
              </div>
            </div>
          </td>
        </tr>
      ))}
    </>
  );
};


// ═══════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════
const AllotmentResultsBoard = ({ examId, onComplete }) => {
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState([]);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const runAllotment = async () => {
    setLoading(true);
    setResults([]);
    try {
      const payload = examId ? { examId } : {};
      const res = await api.post('/coordinator/allocation/run-sequence', payload);
      if (res.success) {
        const data = Array.isArray(res.result) ? res.result : [res.result];
        setResults(data);
        setSelectedIndex(0);
        toast.success(`Allocation complete for ${data.length} exam(s)!`);
        if (onComplete) onComplete();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Allocation engine failed — check server logs.');
    } finally {
      setLoading(false);
    }
  };

  const currentResult = results[selectedIndex];
  const s = currentResult?.summary;

  return (
    <div className="space-y-6">

      {/* ── Trigger Panel ──────────────────────────────────── */}
      <div className="bg-white border border-stone-200/60 rounded-2xl p-6 shadow-card flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1.5">
            <div className="p-2 bg-orange-50 rounded-xl border border-orange-100">
              <Cpu size={20} className="text-orange-600" />
            </div>
            <h3 className="text-lg font-black text-stone-800 tracking-tight">
              Sequence Allotment Engine <span className="text-orange-500 text-sm font-bold ml-1">v3</span>
            </h3>
          </div>
          <p className="text-sm text-stone-500 font-medium max-w-lg">
            Bulk-processing {examId ? 'this exam' : 'all scheduled exams'} with 6:4:2 hierarchy quota,
            1:6 Reliever ratio, and 4-duty emergency buffer.
          </p>
        </div>
        <button
          onClick={runAllotment}
          disabled={loading}
          className="flex-shrink-0 flex items-center gap-2 px-8 py-3 rounded-xl font-black text-sm bg-orange-600 text-white hover:bg-orange-700 shadow-lg shadow-orange-600/20 transition-all disabled:opacity-50 active:scale-95"
        >
          {loading
            ? <><RefreshCw size={18} className="animate-spin" /> Processing...</>
            : <><Cpu size={18} /> Run Engine</>
          }
        </button>
      </div>

      {/* ── Exam Selector (for bulk runs) ────────────────────── */}
      {results.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide">
          {results.map((r, i) => (
            <button
              key={i}
              onClick={() => setSelectedIndex(i)}
              className={`flex-shrink-0 px-4 py-2 rounded-xl text-xs font-black transition-all border ${
                selectedIndex === i
                  ? 'bg-stone-800 text-white border-stone-800 shadow-md'
                  : 'bg-white text-stone-500 border-stone-200 hover:border-stone-400'
              }`}
            >
              {r?.exam?.subject?.code || `Exam ${i+1}`}
            </button>
          ))}
        </div>
      )}

      {/* ── Single Result Details ───────────────────────────── */}
      {currentResult && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-3 duration-500">
          
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-black text-stone-400 uppercase tracking-widest">
              Results for: <span className="text-stone-800">{currentResult.exam?.subject?.name}</span>
            </h4>
            <span className="text-xs text-stone-400 font-bold">
              {currentResult.exam?.date} | {currentResult.exam?.start_time}
            </span>
          </div>

          {/* Summary strip */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <SumCard icon={CheckCircle} label="Rooms Active"       value={currentResult?.roomAssignmentLog?.length ?? 0} />
            <SumCard icon={Users}       label="Primaries Assigned"  value={`${s?.primaryAssigned ?? 0}/${s?.totalPrimaryNeeded ?? 0}`} accent />
            <SumCard icon={Zap}         label="Relievers Assigned"  value={`${s?.relieversAssigned ?? 0}/${s?.relieversNeeded ?? 0}`} />
            <SumCard icon={ShieldCheck} label="Buffer Duties Used"  value={s?.bufferUsed ?? 0} accent={s?.bufferUsed > 0} />
          </div>

          {/* Warnings (Density, Buffer) */}
          {currentResult?.seating?.densityOverride && (
            <div className="flex items-start gap-4 bg-red-50 border border-red-200 rounded-2xl p-5">
              <AlertTriangle size={20} className="text-red-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-red-800">2-Per-Bench Override Triggered</p>
                <p className="text-sm text-red-600 font-medium mt-0.5">
                  Rooms exceeded standard capacity. These rooms are running at double density:&nbsp;
                  <strong>{currentResult?.seating?.overrideRooms?.join(', ')}</strong>
                </p>
              </div>
            </div>
          )}

          {s?.bufferUsed > 0 && (
            <div className="flex items-start gap-4 bg-orange-50 border border-orange-200 rounded-2xl p-5">
              <AlertTriangle size={20} className="text-orange-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-orange-800">Emergency Buffer Activated</p>
                <p className="text-sm text-orange-600 font-medium mt-0.5">
                  {s?.bufferUsed} assignment(s) were drawn from the 4-duty emergency reserve.
                </p>
              </div>
            </div>
          )}

          {/* Per-room assignment table */}
          <div className="bg-white border border-stone-200/60 rounded-2xl shadow-card overflow-hidden">
            <div className="px-8 py-5 border-b border-stone-100 flex items-center justify-between">
              <h4 className="font-black text-stone-800 tracking-tight flex items-center gap-2">
                <MapPin size={18} className="text-orange-500" />
                Per-Room Assignments
              </h4>
              <span className="text-[11px] font-black text-stone-400 uppercase tracking-widest">
                {currentResult.roomAssignmentLog?.length || 0} Rooms Populated
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="bg-stone-50/60 border-b border-stone-100">
                    <th className="px-6 py-4 text-[11px] font-black text-stone-400 uppercase tracking-widest">Room Code</th>
                    <th className="px-6 py-4 text-[11px] font-black text-stone-400 uppercase tracking-widest text-center">Students</th>
                    <th className="px-6 py-4 text-[11px] font-black text-stone-400 uppercase tracking-widest">Assigned Faculty</th>
                    <th className="px-6 py-4 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-50">
                  {currentResult.roomAssignmentLog?.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-6 py-14 text-center text-stone-400 font-medium">
                        No students found for this subject. Ensure student CSV was uploaded.
                      </td>
                    </tr>
                  ) : (
                    currentResult.roomAssignmentLog?.map((room, i) => (
                      <RoomRow key={room.room_id || i} room={room} />
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Reliever panel */}
          {currentResult?.relieverLog?.length > 0 && (
            <div className="bg-white border border-amber-200/60 rounded-2xl shadow-card overflow-hidden">
              <div className="px-8 py-5 border-b border-amber-100 flex items-center gap-2">
                <Zap size={18} className="text-amber-600 fill-amber-400" />
                <h4 className="font-black text-stone-800 tracking-tight">Reliever Assignments</h4>
                <span className="ml-auto text-[11px] font-black text-amber-400 uppercase tracking-widest">
                  Floating · 1 per 6 faculty
                </span>
              </div>

              <div className="divide-y divide-amber-50">
                {currentResult?.relieverLog?.map((r, i) => (
                  <div key={i} className={`flex items-center gap-5 px-8 py-4 ${r.from_buffer ? 'bg-orange-50/30' : ''}`}>
                    <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center font-black text-amber-700 flex-shrink-0">
                      {r.name?.charAt(0)}
                    </div>
                    <div className="flex-1">
                      <p className="font-bold text-stone-800 text-sm">{r.name}</p>
                      <DesigPill designation={r.designation} />
                    </div>
                    <div className="flex gap-2">
                      <RoleTypeBadge roleType="Reliever" />
                      {r.from_buffer && <BufferBadge />}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AllotmentResultsBoard;

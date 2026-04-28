import { useState } from 'react';
import { Link } from 'react-router-dom';
import ROUTES from '../../config/routes';
import api from '../../services/api';
import { formatDate, formatTime } from '../../utils/helpers';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import { Search, Calendar, ChevronLeft, MapPin, Hash } from 'lucide-react';

const StudentSchedule = () => {
  const [query, setQuery]           = useState('');
  const [loading, setLoading]       = useState(false);
  const [studentInfo, setStudentInfo] = useState(null);
  const [exams, setExams]           = useState([]);
  const [searched, setSearched]     = useState(false);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    try {
      const res = await api.get(`/coordinator/student-seat/${query.trim().toUpperCase()}`);
      if (res.success) {
        setStudentInfo(res.student);
        setExams(res.seats.map(s => ({
          id:           Math.random().toString(36),
          subject_code: s.exam?.subject?.code,
          subject_name: s.exam?.subject?.name,
          date:         s.exam?.date,
          start_time:   s.exam?.start_time,
          end_time:     s.exam?.end_time,
          status:       'scheduled',
          room:         s.room_code,
          block_name:   s.block_name,
          seat:         s.seat_number
        })));
      } else {
        setStudentInfo(null);
        setExams([]);
      }
    } catch (err) {
      setStudentInfo(null);
      setExams([]);
    } finally {
      setLoading(false);
      setSearched(true);
    }
  };

  return (
    <div className="min-h-screen bg-stone-50">
      {/* Header */}
      <header className="bg-orange-600 text-white py-6 px-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center font-black text-xl">
              E
            </div>
            <div>
              <h1 className="text-xl font-black">MIT ADT EMS</h1>
              <p className="text-sm opacity-80">Student Seating Portal</p>
            </div>
          </div>
          <Link to={ROUTES.LOGIN} className="flex items-center gap-1.5 text-sm font-bold opacity-80 hover:opacity-100 transition-opacity">
            <ChevronLeft size={16} /> Faculty Login
          </Link>
        </div>
      </header>

      {/* Main */}
      <main className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        <Card className="shadow-card">
          <h2 className="text-xl font-black text-stone-800 mb-1">Find Your Seating Arrangement</h2>
          <p className="text-stone-500 text-sm mb-6">Enter your Roll Number to view your exact room and seat for each exam.</p>

          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-3.5 text-stone-400" size={18} />
              <input
                type="text"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="e.g. CS21001"
                className="w-full pl-10 pr-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-orange-500/10 focus:border-orange-500 transition-all font-medium text-stone-800"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 px-8 py-3 rounded-xl bg-orange-600 text-white font-black text-sm hover:bg-orange-700 shadow-lg shadow-orange-600/20 transition-all disabled:opacity-50"
            >
              {loading
                ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Searching...</>
                : <><Search size={16} /> Search</>
              }
            </button>
          </form>
        </Card>

        {/* Results */}
        {searched && (
          <div className="space-y-6">
            {!studentInfo ? (
              <div className="text-center py-16 bg-white rounded-2xl border border-stone-200 shadow-card">
                <div className="w-16 h-16 bg-stone-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Search className="text-stone-300" size={24} />
                </div>
                <h3 className="text-lg font-black text-stone-800">No Student Found</h3>
                <p className="text-stone-500 mt-1 text-sm">Please check the roll number and try again.</p>
              </div>
            ) : (
              <>
                {/* Student info card */}
                <Card className="border-l-4 border-l-orange-500 shadow-card">
                  <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-2">Student Details</p>
                  <h3 className="text-xl font-black text-stone-800">{studentInfo.name}</h3>
                  <p className="text-stone-600 font-bold mt-0.5">{studentInfo.roll_number}</p>
                  <p className="text-sm text-stone-400 font-medium mt-1">
                    {studentInfo.subject_code && <code className="bg-stone-100 px-1.5 py-0.5 rounded text-xs font-mono mr-2">{studentInfo.subject_code}</code>}
                  </p>
                </Card>

                {/* Exam seats */}
                <div>
                  <h3 className="text-lg font-black text-stone-800 mb-4 flex items-center gap-2">
                    <Calendar size={20} className="text-orange-600" />
                    Exam Seating Plan
                  </h3>

                  {exams.length === 0 ? (
                    <Card>
                      <p className="text-stone-500 text-center py-6 text-sm">
                        No seating allocated yet. Check back after the coordinator publishes the allocation.
                      </p>
                    </Card>
                  ) : (
                    <div className="grid gap-4">
                      {exams.map(exam => (
                        <div key={exam.id} className="bg-white rounded-2xl border border-stone-200/60 p-5 shadow-card hover:border-orange-200 transition-all relative overflow-hidden group">
                          <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-orange-500/70 group-hover:bg-orange-500 transition-colors rounded-l-2xl" />

                          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pl-4">
                            {/* Subject */}
                            <div>
                              <div className="flex items-center gap-2 mb-1">
                                <code className="text-xs bg-orange-50 text-orange-700 px-2 py-0.5 rounded border border-orange-200 font-mono font-bold">
                                  {exam.subject_code}
                                </code>
                                <span className="text-xs bg-amber-50 text-amber-700 px-2 py-0.5 rounded border border-amber-200 font-bold uppercase">
                                  {exam.status}
                                </span>
                              </div>
                              <h4 className="text-lg font-black text-stone-800">{exam.subject_name || 'Examination'}</h4>
                            </div>

                            {/* Date / Time */}
                            <div className="flex flex-wrap items-center gap-3 text-sm font-medium">
                              <div className="bg-stone-50 px-4 py-2 border border-stone-100 rounded-xl flex items-center gap-2">
                                <span className="text-stone-400">Date:</span>
                                <span className="text-stone-800 font-bold">{formatDate(exam.date)}</span>
                              </div>
                              <div className="bg-stone-50 px-4 py-2 border border-stone-100 rounded-xl flex items-center gap-2">
                                <span className="text-stone-400">Time:</span>
                                <span className="text-stone-800 font-bold">{formatTime(exam.start_time)}</span>
                              </div>
                            </div>

                            {/* Room & Seat — warm amber/stone, NO blue/green */}
                            <div className="flex flex-col items-start md:items-end gap-1.5">
                              <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest">Seating</p>
                              <div className="flex gap-2 flex-wrap">
                                <span className="flex items-center gap-1.5 bg-amber-50 text-amber-700 px-3 py-1.5 rounded-xl border border-amber-200 font-bold text-sm">
                                  <MapPin size={14} />
                                  {exam.room}
                                </span>
                                <span className="flex items-center gap-1.5 bg-stone-100 text-stone-700 px-3 py-1.5 rounded-xl border border-stone-200 font-bold font-mono text-sm">
                                  <Hash size={14} />
                                  {exam.seat}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </main>
    </div>
  );
};

export default StudentSchedule;

import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { toast } from 'react-toastify';
import { 
  PieChart, FileText, Download, Search, 
  MapPin, Users, Calendar, Clock, ChevronRight,
  Monitor, Layout, Layers
} from 'lucide-react';
import { formatDate } from '../../utils/helpers';

const SeatingArrangement = () => {
  const [exams, setExams] = useState([]);
  const [selectedExam, setSelectedExam] = useState(null);
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    fetchExams();
  }, []);

  const fetchExams = async () => {
    try {
      const res = await api.get('/coordinator/allocation/summary'); // Reusing this to get exam list
      if (res.success) setExams(res.exams || []);
    } catch (err) {
      toast.error('Failed to load exams');
    }
  };

  const fetchPlan = async (examId) => {
    setLoading(true);
    try {
      const res = await api.get(`/seating/${examId}`);
      if (res.success) setPlan(res);
    } catch (err) {
      toast.error('No seating plan found for this exam');
      setPlan(null);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async () => {
    if (!selectedExam) return;
    setGenerating(true);
    try {
      const res = await api.post(`/seating/generate/${selectedExam.id}`);
      if (res.success) {
        toast.success('Seating arrangement generated successfully');
        fetchPlan(selectedExam.id);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Generation failed');
    } finally {
      setGenerating(false);
    }
  };

  const handleDownloadPDF = async () => {
    if (!selectedExam) return;
    try {
      toast.info('Preparing PDF...');
      const response = await api.get(`/seating/${selectedExam.id}/export/pdf`, {
        responseType: 'blob'
      });
      
      // Create a URL for the blob
      const blob = response instanceof Blob ? response : new Blob([response]);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `seating_${selectedExam.id}.pdf`);
      document.body.appendChild(link);
      link.click();
      
      // Cleanup
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error('Failed to download PDF');
    }
  };

  return (
    <div className="bg-stone-50 min-h-full p-6 space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-stone-800 tracking-tight flex items-center gap-3">
          <PieChart className="text-orange-600" size={28} />
          Seating Arrangement
        </h1>
        <p className="text-sm text-stone-500 font-medium mt-1">
          Generate, view, and export room-wise seating plans for all scheduled exams.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Exam List */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-3xl border border-stone-200/60 p-6 shadow-sm">
            <h3 className="text-xs font-black text-stone-400 uppercase tracking-widest mb-6 flex items-center gap-2">
              <Calendar size={14} /> Select Exam
            </h3>
            <div className="space-y-2">
              {exams.map(exam => (
                <button
                  key={exam.id}
                  onClick={() => {
                    setSelectedExam(exam);
                    fetchPlan(exam.id);
                  }}
                  className={`w-full text-left p-4 rounded-2xl border transition-all group ${
                    selectedExam?.id === exam.id
                      ? 'bg-orange-600 border-orange-600 shadow-lg shadow-orange-600/20 text-white'
                      : 'bg-stone-50 border-stone-100 text-stone-600 hover:bg-white hover:border-stone-200'
                  }`}
                >
                  <div className="flex justify-between items-start mb-1">
                    <p className="font-black text-sm tracking-tight truncate max-w-[150px]">
                      {exam.subject?.name}
                    </p>
                    <ChevronRight size={14} className={selectedExam?.id === exam.id ? 'text-white' : 'text-stone-300'} />
                  </div>
                  <div className={`flex items-center gap-3 text-[10px] font-bold uppercase tracking-widest ${selectedExam?.id === exam.id ? 'text-orange-100' : 'text-stone-400'}`}>
                    <span>{formatDate(exam.date)}</span>
                    <span>•</span>
                    <span>{exam.start_time}</span>
                  </div>
                </button>
              ))}
              {exams.length === 0 && (
                <div className="py-10 text-center">
                  <p className="text-stone-400 text-sm font-bold italic">No exams found</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: Plan Display */}
        <div className="lg:col-span-8">
          {!selectedExam ? (
            <div className="bg-white rounded-[2.5rem] border border-dashed border-stone-200 p-20 flex flex-col items-center justify-center text-center shadow-sm">
              <div className="w-20 h-20 bg-stone-50 rounded-3xl flex items-center justify-center text-stone-200 mb-6 border border-stone-100">
                <Layout size={32} />
              </div>
              <h3 className="text-xl font-black text-stone-800 tracking-tight mb-2">No Exam Selected</h3>
              <p className="text-stone-400 text-sm font-medium max-w-xs mx-auto">
                Select an exam from the left panel to view or generate its seating arrangement.
              </p>
            </div>
          ) : (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
              {/* Exam Detail Card */}
              <div className="bg-white rounded-3xl border border-stone-200/60 p-8 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <h2 className="text-2xl font-black text-stone-800 tracking-tight">{selectedExam.subject?.name}</h2>
                    <span className="px-3 py-1 rounded-lg bg-stone-100 text-stone-500 text-[10px] font-black uppercase tracking-widest border border-stone-200">
                      {selectedExam.subject_id}
                    </span>
                  </div>
                  <div className="flex items-center gap-6 text-stone-400 text-xs font-bold uppercase tracking-widest">
                    <span className="flex items-center gap-2"><Calendar size={14} className="text-orange-500" /> {formatDate(selectedExam.date)}</span>
                    <span className="flex items-center gap-2"><Clock size={14} className="text-orange-500" /> {selectedExam.start_time} - {selectedExam.end_time}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {!plan ? (
                    <button
                      onClick={handleGenerate}
                      disabled={generating}
                      className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-orange-600 text-white text-sm font-black hover:bg-orange-700 shadow-lg shadow-orange-600/20 transition-all disabled:opacity-50"
                    >
                      {generating ? <RefreshCw className="animate-spin" size={18} /> : <Layers size={18} />}
                      Generate Plan
                    </button>
                  ) : (
                    <>
                      <button
                        onClick={handleGenerate}
                        disabled={generating}
                        className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-stone-100 text-stone-600 text-sm font-black hover:bg-stone-200 transition-all disabled:opacity-50"
                      >
                        Regenerate
                      </button>
                      <button
                        onClick={handleDownloadPDF}
                        className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-emerald-600 text-white text-sm font-black hover:bg-emerald-700 shadow-lg shadow-emerald-600/20 transition-all"
                      >
                        <Download size={18} />
                        Download PDF (A4)
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Seating Plan View */}
              {loading ? (
                <div className="bg-white rounded-3xl border border-stone-200 p-20 flex justify-center items-center">
                  <div className="animate-spin w-10 h-10 border-3 border-orange-500 border-t-transparent rounded-full" />
                </div>
              ) : plan ? (
                <div className="space-y-8">
                  {plan.rooms.map((room, idx) => (
                    <div key={idx} className="bg-white rounded-3xl border border-stone-200/60 overflow-hidden shadow-sm">
                      <div className="px-8 py-5 border-b border-stone-100 bg-stone-50/50 flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center text-orange-600 border border-orange-100">
                            <MapPin size={18} />
                          </div>
                          <div>
                            <h3 className="font-black text-stone-800 tracking-tight">Room {room.room}</h3>
                            <p className="text-[10px] text-stone-400 font-bold uppercase tracking-widest">{room.block}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-black text-stone-800">{room.students.length}</p>
                          <p className="text-[9px] text-stone-400 font-black uppercase tracking-widest">Students</p>
                        </div>
                      </div>
                      
                      <div className="p-0">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-stone-50/30">
                              <th className="px-8 py-4 text-[10px] font-black text-stone-400 uppercase tracking-[0.15em]">Seat</th>
                              <th className="px-8 py-4 text-[10px] font-black text-stone-400 uppercase tracking-[0.15em]">Roll No</th>
                              <th className="px-8 py-4 text-[10px] font-black text-stone-400 uppercase tracking-[0.15em]">Student Name</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-stone-50">
                            {room.students.map((student, sidx) => (
                              <tr key={sidx} className="hover:bg-stone-50/50 transition-colors group">
                                <td className="px-8 py-4 font-mono text-sm text-orange-600 font-bold">{student.seat}</td>
                                <td className="px-8 py-4 font-black text-stone-800 text-sm tracking-tight">{student.roll}</td>
                                <td className="px-8 py-4 text-stone-600 text-sm font-medium">{student.name}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-white rounded-3xl border border-stone-200 p-20 text-center shadow-sm">
                  <FileText size={40} className="mx-auto text-stone-200 mb-4" />
                  <p className="font-bold text-stone-400">No seating plan generated yet.</p>
                  <p className="text-sm text-stone-400 mt-1">Click the button above to generate the arrangement.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SeatingArrangement;

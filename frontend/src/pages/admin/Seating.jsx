import { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';
import { handleError, handleSuccess, formatDate, formatTime } from '../../utils/helpers';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Loader from '../../components/common/Loader';
import { Download, FileText, Settings2 } from 'lucide-react';

const Seating = () => {
  const [exams, setExams] = useState([]);
  const [selectedExamId, setSelectedExamId] = useState('');
  const [seatingPlan, setSeatingPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  // Load upcoming exams
  const fetchExams = useCallback(async () => {
    try {
      const res = await api.get('/schedules');
      if (res.success) {
        setExams(res.exams);
        if (res.exams.length > 0) {
          setSelectedExamId(res.exams[0].id);
        }
      }
    } catch (err) {
      handleError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchExams(); }, [fetchExams]);

  // Load plan when exam changes
  useEffect(() => {
    const fetchPlan = async () => {
      if (!selectedExamId) return;
      try {
        setLoading(true);
        const res = await api.get(`/seating/${selectedExamId}`);
        if (res.success) {
          // Group by room for UI display
          const grouped = res.plan.reduce((acc, row) => {
            const roomNum = row.classrooms?.room_number;
            if (!acc[roomNum]) acc[roomNum] = [];
            acc[roomNum].push(row);
            return acc;
          }, {});
          setSeatingPlan(Object.keys(grouped).length > 0 ? grouped : null);
        }
      } catch (err) {
        setSeatingPlan(null);
      } finally {
        setLoading(false);
      }
    };
    fetchPlan();
  }, [selectedExamId]);

  const handleGenerate = async () => {
    if (!selectedExamId) return;
    try {
      setGenerating(true);
      const res = await api.post(`/seating/generate/${selectedExamId}`);
      if (res.success) {
        handleSuccess('Seating arrangement generated successfully');
        // Refresh local state
        const resPlan = await api.get(`/seating/${selectedExamId}`);
        if (resPlan.success) {
          const grouped = resPlan.plan.reduce((acc, row) => {
            const roomNum = row.classrooms?.room_number;
            if (!acc[roomNum]) acc[roomNum] = [];
            acc[roomNum].push(row);
            return acc;
          }, {});
          setSeatingPlan(grouped);
        }
      }
    } catch (err) {
      handleError(err);
    } finally {
      setGenerating(false);
    }
  };

  const selectedExamDetails = exams.find(e => e.id === selectedExamId);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Seating Arrangement</h1>
          <p className="text-sm text-slate-500 mt-1">Generate dynamic arrangement using available capacity</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Sidebar Controls */}
        <div className="col-span-1 space-y-4">
          <Card title="Select Exam">
            {loading && exams.length === 0 ? <Loader size={20} /> : (
              <div className="flex flex-col gap-2">
                <select 
                  className="select w-full bg-slate-50"
                  value={selectedExamId}
                  onChange={(e) => setSelectedExamId(e.target.value)}
                >
                  <option value="" disabled>Choose an exam...</option>
                  {exams.map(e => (
                    <option key={e.id} value={e.id}>
                      {e.subject_code} ({formatDate(e.date)})
                    </option>
                  ))}
                </select>

                {selectedExamDetails && (
                  <div className="mt-4 p-4 bg-blue-50/50 rounded-xl border border-blue-100 text-sm">
                    <p className="font-semibold text-slate-800 mb-2">{selectedExamDetails.subject_name}</p>
                    <div className="space-y-1 text-slate-600">
                      <p>Time: <span className="font-medium text-slate-800">{formatTime(selectedExamDetails.start_time)}</span></p>
                      <p>Students: <span className="font-medium text-slate-800">{selectedExamDetails.student_count}</span></p>
                      <p>Status: <span className="font-medium text-slate-800 capitalize">{selectedExamDetails.status}</span></p>
                    </div>
                  </div>
                )}

                <Button 
                  className="w-full mt-4 justify-center" 
                  icon={Settings2}
                  onClick={handleGenerate}
                  isLoading={generating}
                >
                  {seatingPlan ? 'Regenerate Plan' : 'Generate Plan'}
                </Button>
              </div>
            )}
          </Card>

          {seatingPlan && (
            <Card title="Export Plan">
              <div className="flex flex-col gap-3 mt-2">
                <a 
                  href={`/api/seating/${selectedExamId}/export/pdf`}
                  className="btn btn-secondary justify-center w-full group"
                  target="_blank" rel="noreferrer"
                >
                  <FileText className="text-red-500 group-hover:scale-110 transition-transform" size={18} />
                  Download PDF
                </a>
                <a 
                  href={`/api/seating/${selectedExamId}/export/excel`}
                  className="btn btn-secondary justify-center w-full group"
                >
                  <Download className="text-emerald-500 group-hover:scale-110 transition-transform" size={18} />
                  Download Excel
                </a>
              </div>
            </Card>
          )}
        </div>

        {/* Main View */}
        <div className="col-span-1 lg:col-span-3">
          <Card className="min-h-[500px]">
            {loading ? (
              <Loader />
            ) : !selectedExamId ? (
              <div className="text-center py-20 text-slate-500">
                Please select an exam from the sidebar.
              </div>
            ) : !seatingPlan ? (
              <div className="text-center py-20 text-slate-500 border-2 border-dashed border-slate-200 rounded-xl bg-slate-50">
                <p className="font-medium text-slate-700">No seating plan generated yet.</p>
                <p className="text-sm mt-1">Click "Generate Plan" to distribute students.</p>
              </div>
            ) : (
              <div className="space-y-8">
                {Object.keys(seatingPlan).map(room => (
                  <div key={room} className="border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                    <div className="bg-slate-100 flex items-center gap-3 px-5 py-3 border-b border-slate-200">
                      <div className="font-bold text-slate-800 text-lg">Room: {room}</div>
                      <span className="badge badge-blue">
                        {seatingPlan[room].length} Students
                      </span>
                      <span className="text-sm text-slate-500 ml-auto">
                        Building: {seatingPlan[room][0]?.classrooms?.building}
                      </span>
                    </div>
                    
                    <div className="p-4 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 bg-white">
                      {seatingPlan[room].map(seat => (
                        <div key={seat.seat_number} className="border border-slate-200 rounded-lg p-3 hover:border-primary hover:shadow-sm transition-all text-center">
                          <p className="text-xs text-slate-500 font-mono mb-1">{seat.seat_number}</p>
                          <p className="font-bold text-slate-800 text-sm truncate" title={seat.students?.roll_number}>
                            {seat.students?.roll_number}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Seating;

import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { 
  ShieldAlert, 
  User, 
  MapPin, 
  Search,
  Check,
  X,
  AlertTriangle
} from 'lucide-react';
import { toast } from 'react-toastify';

const MasterRoster = () => {
  const [exams, setExams] = useState([]);
  const [facultyList, setFacultyList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Override Modal State
  const [isOverrideModalOpen, setIsOverrideModalOpen] = useState(false);
  const [selectedAllocation, setSelectedAllocation] = useState(null); // { examId, roomId, oldFacultyName }
  const [newFacultyId, setNewFacultyId] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [rosterRes, facultyRes] = await Promise.all([
        api.get('/hod/master-roster'),
        api.get('/hod/faculty-list')
      ]);
      
      if (rosterRes.success) {
        // We only want exams that have allocations
        const examsWithAllocations = rosterRes.exams.filter(e => e.allocations && e.allocations.length > 0);
        setExams(examsWithAllocations);
      }
      if (facultyRes.success) setFacultyList(facultyRes.faculty);
    } catch (err) {
      console.error('Failed to load roster data');
      toast.error('Failed to load roster data.');
    } finally {
      setLoading(false);
    }
  };

  const openOverrideModal = (examId, roomId, faculty) => {
    setSelectedAllocation({ examId, roomId, oldFacultyName: faculty ? faculty.name : 'Unassigned', oldFacultyId: faculty ? faculty.id : null });
    setNewFacultyId('');
    setIsOverrideModalOpen(true);
  };

  const handleOverride = async () => {
    if (!newFacultyId) {
      toast.warning('Please select a new faculty member.');
      return;
    }
    if (selectedAllocation.oldFacultyId === newFacultyId) {
      toast.info('Faculty is already assigned to this duty.');
      return;
    }

    try {
      setActionLoading(true);
      const res = await api.post('/hod/force-override', {
        examId: selectedAllocation.examId,
        roomId: selectedAllocation.roomId,
        newFacultyId
      });

      if (res.success) {
        toast.success(res.message || 'Force override successful.');
        setIsOverrideModalOpen(false);
        fetchData(); // Refresh the roster
      }
    } catch (err) {
      console.error('Failed to force override', err);
      toast.error(err.response?.data?.message || 'Override failed.');
    } finally {
      setActionLoading(false);
    }
  };

  const filteredExams = (exams || []).filter(ex => 
    ex.subject?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    ex.allocations.some(a => a.faculty?.name.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  if (loading) return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-emerald-500"></div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 p-6 lg:p-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-slate-800 flex items-center gap-3">
            Force Assigned
          </h2>
          <p className="text-slate-500 mt-1">Ultimate authority to bypass allocations and forcefully reassign duties.</p>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          <input 
            type="text" 
            placeholder="Search subject or faculty..."
            className="pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-800 focus:ring-2 focus:ring-red-500/20 focus:border-red-500 outline-none w-full md:w-64 transition-all shadow-sm"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="bg-white border border-slate-200 shadow-sm rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-6 py-4 font-semibold text-slate-600">Exam details</th>
                <th className="px-6 py-4 font-semibold text-slate-600">Room</th>
                <th className="px-6 py-4 font-semibold text-slate-600">Allocated Faculty</th>
                <th className="px-6 py-4 font-semibold text-slate-600 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredExams.map((exam) => (
                <React.Fragment key={exam.id}>
                  {exam.allocations.map((alloc, idx) => (
                    <tr key={alloc.id} className="hover:bg-slate-50 transition-colors group">
                      {idx === 0 && (
                        <td className="px-6 py-4 align-top" rowSpan={exam.allocations.length}>
                          <p className="font-bold text-slate-800">{exam.subject?.name}</p>
                          <p className="text-xs text-slate-500 mt-1">{new Date(exam.date).toLocaleDateString()} • {exam.start_time}</p>
                        </td>
                      )}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <MapPin size={14} className="text-blue-500" />
                          <span className="text-slate-600">{alloc.classroom?.raw_code}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-emerald-600 border border-slate-200">
                            <User size={14} />
                          </div>
                          <div>
                            <p className="font-medium text-slate-800">{alloc.faculty?.name || 'Unassigned'}</p>
                            <p className="text-[10px] text-slate-500">{alloc.faculty?.designation || 'N/A'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button 
                          onClick={() => openOverrideModal(exam.id, alloc.classroom?.id, alloc.faculty)}
                          className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors shadow-sm"
                        >
                          Force Reassign
                        </button>
                      </td>
                    </tr>
                  ))}
                </React.Fragment>
              ))}
              {filteredExams.length === 0 && (
                <tr>
                  <td colSpan="4" className="px-6 py-12 text-center text-slate-500">
                    No active allocations found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Override Modal */}
      {isOverrideModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-800/50 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-6 shadow-xl">
            <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2 mb-2">
              <ShieldAlert className="text-red-500" /> Force Override
            </h3>
            <p className="text-sm text-slate-600 mb-6">
              You are bypassing system quotas to reassign this duty. This action will be logged.
            </p>
            
            <div className="space-y-4">
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Current Assignee</p>
                <p className="text-slate-800 font-medium">{selectedAllocation?.oldFacultyName}</p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">
                  Select New Faculty
                </label>
                <select
                  value={newFacultyId}
                  onChange={(e) => setNewFacultyId(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-4 py-3 text-slate-800 focus:ring-2 focus:ring-red-500/20 focus:border-red-500 outline-none transition-all"
                >
                  <option value="">-- Choose Faculty --</option>
                  {facultyList.map(faculty => (
                    <option key={faculty.id} value={faculty.id}>
                      {faculty.name} ({faculty.department})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-8">
              <button 
                onClick={() => setIsOverrideModalOpen(false)}
                className="px-4 py-2 rounded-lg font-medium text-slate-600 hover:bg-slate-100 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={handleOverride}
                disabled={actionLoading || !newFacultyId}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-sm flex items-center gap-2"
              >
                <AlertTriangle size={16} />
                {actionLoading ? 'Executing...' : 'Execute Override'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MasterRoster;

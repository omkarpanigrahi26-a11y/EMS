import React, { useState } from 'react';
import api from '../../services/api';
import { toast } from 'react-toastify';
import PhaseIndicator from '../../components/coordinator/PhaseIndicator';
import CSVDropzone from '../../components/coordinator/CSVDropzone';
import { Trash2 } from 'lucide-react';

const DataIngestion = () => {
  const [activeTab, setActiveTab] = useState('students');
  const [mode, setMode] = useState('bulk'); // 'bulk' or 'manual'
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  
  // Data State
  const [tableData, setTableData] = useState([]);
  const [dataLoading, setDataLoading] = useState(false);

  // Manual Form States
  const [studentForm, setStudentForm] = useState({ name: '', roll_number: '', email: '', department: '', year: '', semester: '', subject_code: '',elective: '', });
  const [facultyForm, setFacultyForm] = useState({ name: '', email: '', department: '', designation: 'assistant' });
  const [examForm, setExamForm] = useState({ subject_code: '', subject_name: '', date: '', start_time: '', end_time: '', department: '', year: '', semester: '' });

  const fetchData = async () => {
    setDataLoading(true);
    try {
      const res = await api.get(`/coordinator/${activeTab}`);
      if (res.success) {
        setTableData(res[activeTab] || []);
      }
    } catch (err) {
      console.error('Failed to fetch data', err);
    } finally {
      setDataLoading(false);
    }
  };

  React.useEffect(() => {
    fetchData();
  }, [activeTab]);

  const handleUpload = async (file) => {
    setLoading(true);
    setResult(null);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await api.post(`/coordinator/ingest/${activeTab}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (res.success) {
        toast.success(`Successfully inserted ${res.inserted} records!`);
        setResult(res);
        fetchData();
      } else {
        toast.error('Failed to parse file or no valid records found.');
        setResult(res);
      }
    } catch (err) {
      toast.error('Upload failed. Check file format.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    let payload = {};
    if (activeTab === 'students') payload = { ...studentForm, year: parseInt(studentForm.year), semester: parseInt(studentForm.semester) };
    if (activeTab === 'faculty') payload = facultyForm;
    if (activeTab === 'exams') payload = { ...examForm, year: parseInt(examForm.year), semester: parseInt(examForm.semester) };

    try {
      const res = await api.post(`/coordinator/${activeTab}`, payload);
      if (res.success) {
        toast.success(`Manual entry added successfully!`);
        // Reset forms
        if (activeTab === 'students') setStudentForm({ name: '', roll_number: '', email: '', department: '', year: '', semester: '', subject_code: '' });
        if (activeTab === 'faculty') setFacultyForm({ name: '', email: '', department: '', designation: 'assistant' });
        if (activeTab === 'exams') setExamForm({ subject_code: '', subject_name: '', date: '', start_time: '', end_time: '', department: '', year: '', semester: '' });
        fetchData();
      }
    } catch (err) {
      toast.error(err.message || 'Failed to add manual entry. Check console or verify fields.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetData = async () => {
    if (!window.confirm('WARNING: This will permanently delete ALL imported students, faculty, exams, and rooms from the database. Are you absolutely sure?')) {
      return;
    }
    
    setLoading(true);
    try {
      const res = await api.post('/coordinator/ingest/reset');
      if (res.success) {
        toast.success(res.message || 'Database reset successfully');
        setResult(null);
        fetchData();
      }
    } catch (err) {
      toast.error('Failed to reset database');
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: 'students', label: 'Students' },
    { id: 'faculty', label: 'Faculty' },
    { id: 'exams', label: 'Exams' }
  ];

  const handleTabSwitch = (tabId) => {
    setActiveTab(tabId);
    setResult(null);
  };

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-64px)] p-6 max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 mb-4">Data Ingestion (Phase 1)</h1>
          <PhaseIndicator currentPhase={1} />
        </div>
        <button
          onClick={handleResetData}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 border border-red-200 hover:bg-red-100 rounded-lg text-sm font-bold transition-all disabled:opacity-50"
        >
          <Trash2 size={16} /> Reset Database
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Left Nav */}
        <div className="lg:col-span-1 bg-white rounded-xl shadow-sm border border-slate-200 p-4 flex flex-col gap-6 h-fit">
          <div className="flex flex-col gap-2">
            <h3 className="text-sm font-bold text-slate-500 uppercase tracking-older mb-2">Select Category</h3>
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => handleTabSwitch(tab.id)}
                className={`text-left px-4 py-3 rounded-lg font-medium transition-all ${
                  activeTab === tab.id 
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-sm' 
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                {tab.label} Database
              </button>
            ))}
          </div>
          
          <div className="border-t border-slate-200 pt-4">
            <h3 className="text-sm font-bold text-slate-500 uppercase tracking-older mb-3">Input Method</h3>
            <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200">
               <button 
                 onClick={() => setMode('bulk')}
                 className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-colors ${mode === 'bulk' ? 'bg-emerald-600 text-white shadow-md' : 'text-slate-600 hover:text-slate-800'}`}
               >Bulk CSV</button>
               <button 
                 onClick={() => setMode('manual')}
                 className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-colors ${mode === 'manual' ? 'bg-amber-500 text-white shadow-md' : 'text-slate-600 hover:text-slate-800'}`}
               >Manual Add</button>
            </div>
          </div>
        </div>

        {/* Right Content */}
        <div className="lg:col-span-3 space-y-6">
          
          {/* Current Data Table */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 overflow-hidden">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-800 capitalize">Current {activeTab} Records ({tableData.length})</h3>
              <button 
                onClick={fetchData}
                className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
              >
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path></svg>
                Refresh Data
              </button>
            </div>
            
            <div className="overflow-x-auto max-h-[300px] custom-scrollbar">
              {dataLoading ? (
                <div className="text-slate-500 text-sm py-4">Loading data...</div>
              ) : tableData.length === 0 ? (
                <div className="text-slate-500 text-sm py-4">No records found. Upload a CSV below or add manually.</div>
              ) : (
                <table className="w-full text-left border-collapse min-w-[600px]">
                  <thead className="bg-slate-50 border-b border-slate-200 sticky top-0">
                    <tr>
                      {activeTab === 'students' && (
                        <>
                          <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase">Roll No</th>
                          <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase">Name</th>
                          <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase">Department</th>
                          <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase">Subject</th>
                        </>
                      )}
                      {activeTab === 'faculty' && (
                        <>
                          <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase">Name</th>
                          <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase">Email</th>
                          <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase">Department</th>
                          <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase">Designation</th>
                        </>
                      )}
                      {activeTab === 'exams' && (
                        <>
                          <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase">Subject</th>
                          <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase">Date</th>
                          <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase">Time</th>
                          <th className="px-4 py-3 text-xs font-bold text-slate-500 uppercase">Students</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {tableData.map((row, idx) => (
                      <tr key={row.id || idx} className="hover:bg-slate-50 transition-colors">
                        {activeTab === 'students' && (
                          <>
                            <td className="px-4 py-3 text-sm text-slate-800 font-medium">{row.roll_number}</td>
                            <td className="px-4 py-3 text-sm text-slate-600">{row.name}</td>
                            <td className="px-4 py-3 text-sm text-slate-600">{row.department}</td>
                            <td className="px-4 py-3 text-sm text-slate-600">{row.subject_code}</td>
                          </>
                        )}
                        {activeTab === 'faculty' && (
                          <>
                            <td className="px-4 py-3 text-sm text-slate-800 font-medium">{row.name}</td>
                            <td className="px-4 py-3 text-sm text-slate-600">{row.email}</td>
                            <td className="px-4 py-3 text-sm text-slate-600">{row.department}</td>
                            <td className="px-4 py-3 text-sm text-slate-600 capitalize">{row.designation}</td>
                          </>
                        )}
                        {activeTab === 'exams' && (
                          <>
                            <td className="px-4 py-3 text-sm text-slate-800 font-medium">{row.subject?.code} - {row.subject?.name}</td>
                            <td className="px-4 py-3 text-sm text-slate-600">{row.date}</td>
                            <td className="px-4 py-3 text-sm text-slate-600">{row.start_time} to {row.end_time}</td>
                            <td className="px-4 py-3 text-sm text-slate-600">{row.student_count || 0}</td>
                          </>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 min-h-[400px]">
             
             {mode === 'bulk' ? (
               <div className="animate-fade-in space-y-6 p-6">
                  <div>
                    <h2 className="text-xl font-bold text-slate-800 capitalize">Upload {activeTab} Records</h2>
                    <p className="text-slate-500 text-sm mt-1">Ensure your CSV matches the exact formatting rules before uploading.</p>
                    
                    {/* CSV Format Helper */}
                    <div className="mt-3 p-3 bg-slate-50 border border-slate-200 rounded-lg">
                      <p className="text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">Required CSV Columns:</p>
                      <div className="flex flex-wrap gap-1.5">
                        {activeTab === 'students' && ['roll_number', 'name', 'email', 'subject_code', 'department', 'year', 'semester','elective'].map(col => (
                          <code key={col} className="bg-white px-2 py-0.5 rounded text-emerald-600 border border-slate-200 text-xs">{col}</code>
                        ))}
                        {activeTab === 'faculty' && ['name', 'email', 'department', 'designation'].map(col => (
                          <code key={col} className="bg-white px-2 py-0.5 rounded text-emerald-600 border border-slate-200 text-xs">{col}</code>
                        ))}
                        {activeTab === 'exams' && ['subject_code', 'subject_name', 'date', 'start_time', 'end_time', 'department', 'year', 'semester'].map(col => (
                          <code key={col} className="bg-white px-2 py-0.5 rounded text-emerald-600 border border-slate-200 text-xs">{col}</code>
                        ))}
                      </div>
                      <p className="text-[10px] text-slate-400 mt-2 italic">
                        {activeTab === 'faculty' && "* Designation must be: assistant, associate, or professor"}
                        {activeTab === 'exams' && "* Date: YYYY-MM-DD | Time: HH:MM (24hr format)"}
                      </p>
                    </div>
                  </div>
                 
                 <div className="bg-slate-50 p-6 rounded-xl border border-slate-200">
                    <CSVDropzone onUpload={handleUpload} loading={loading} />
                 </div>

                 {result && (
                   <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm">
                     <h4 className="font-semibold text-slate-800 mb-3 flex items-center gap-2">
                       <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Upload Summary
                     </h4>
                     <div className="grid grid-cols-3 gap-4 mb-4">
                        <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 text-center">
                          <div className="text-2xl font-bold text-emerald-600">{result.inserted}</div>
                          <div className="text-xs text-slate-500 uppercase">Inserted</div>
                        </div>
                        {result.skipped && (
                          <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 text-center">
                            <div className="text-2xl font-bold text-amber-500">{result.skipped.length}</div>
                            <div className="text-xs text-slate-500 uppercase">Skipped</div>
                          </div>
                        )}
                        {result.errors && (
                          <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 text-center">
                            <div className="text-2xl font-bold text-red-500">{result.errors.length}</div>
                            <div className="text-xs text-slate-500 uppercase">Errors</div>
                          </div>
                        )}
                     </div>

                     {result.errors?.length > 0 && (
                       <div className="max-h-48 overflow-y-auto bg-red-50 p-3 rounded-lg text-xs leading-relaxed text-red-600 border border-red-200">
                         {result.errors.map((err, i) => <div key={i} className="mb-1 border-b border-red-200 pb-1">{err}</div>)}
                       </div>
                     )}
                   </div>
                 )}
               </div>
             ) : (
               <div className="animate-fade-in space-y-6 p-6">
                 <div>
                    <h2 className="text-xl font-bold text-slate-800 capitalize">Manual {activeTab} Registration</h2>
                    <p className="text-slate-500 text-sm mt-1">Directly inject single records into the database.</p>
                 </div>

                 <form onSubmit={handleManualSubmit} className="space-y-6 bg-slate-50 p-6 rounded-xl border border-slate-200">
                    
                    {/* STUDENTS FORM */}
                    {activeTab === 'students' && (
                      <div className="grid grid-cols-2 gap-4">
                        <div className="col-span-2">
                          <label className="text-sm text-slate-600 font-medium mb-1 block">Full Name</label>
                          <input type="text" required className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-colors bg-white text-slate-800" value={studentForm.name} onChange={e => setStudentForm({...studentForm, name: e.target.value})} />
                        </div>
                        <div>
                          <label className="text-sm text-slate-600 font-medium mb-1 block">Roll Number</label>
                          <input type="text" required className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-colors bg-white text-slate-800" value={studentForm.roll_number} onChange={e => setStudentForm({...studentForm, roll_number: e.target.value})} />
                        </div>
                        <div>
                          <label className="text-sm text-slate-600 font-medium mb-1 block">System Email</label>
                          <input type="email" required className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-colors bg-white text-slate-800" value={studentForm.email} onChange={e => setStudentForm({...studentForm, email: e.target.value})} />
                        </div>
                        <div>
                          <label className="text-sm text-slate-600 font-medium mb-1 block">Department</label>
                          <input type="text" required className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-colors bg-white text-slate-800" value={studentForm.department} onChange={e => setStudentForm({...studentForm, department: e.target.value})} />
                        </div>
                        <div>
                          <label className="text-sm text-slate-600 font-medium mb-1 block">Academic Year</label>
                          <input type="number" required min="1" max="5" className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-colors bg-white text-slate-800" value={studentForm.year} onChange={e => setStudentForm({...studentForm, year: e.target.value})} />
                        </div>
                        <div>
                          <label className="text-sm text-slate-600 font-medium mb-1 block">Semester</label>
                          <input type="number" required min="1" max="10" className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-colors bg-white text-slate-800" value={studentForm.semester} onChange={e => setStudentForm({...studentForm, semester: e.target.value})} />
                        </div>
                        <div>
                          <label className="text-sm text-slate-600 font-medium mb-1 block">Elective</label>
                          <input type="number" required min="1" max="10" className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-colors bg-white text-slate-800" value={studentForm.elective} onChange={e => setStudentForm({...studentForm, elective: e.target.value})} />
                        </div>
                        <div className="col-span-2">
                          <label className="text-sm text-slate-600 font-medium mb-1 block">Registered Subject Code</label>
                          <input type="text" required className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-colors bg-white text-slate-800" value={studentForm.subject_code} placeholder="Must perfectly match target subject" onChange={e => setStudentForm({...studentForm, subject_code: e.target.value.toUpperCase()})} />
                        </div>
                      </div>
                    )}

                    {/* FACULTY FORM */}
                    {activeTab === 'faculty' && (
                      <div className="grid grid-cols-2 gap-4">
                        <div className="col-span-2">
                          <label className="text-sm text-slate-600 font-medium mb-1 block">Full Name</label>
                          <input type="text" required className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-colors bg-white text-slate-800" value={facultyForm.name} onChange={e => setFacultyForm({...facultyForm, name: e.target.value})} />
                        </div>
                        <div className="col-span-2">
                          <label className="text-sm text-slate-600 font-medium mb-1 block">Work Email</label>
                          <input type="email" required className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-colors bg-white text-slate-800" value={facultyForm.email} onChange={e => setFacultyForm({...facultyForm, email: e.target.value})} />
                        </div>
                        <div className="col-span-2">
                          <label className="text-sm text-slate-600 font-medium mb-1 block">Department Center</label>
                          <input type="text" required className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-colors bg-white text-slate-800" value={facultyForm.department} onChange={e => setFacultyForm({...facultyForm, department: e.target.value})} />
                        </div>
                        <div className="col-span-2">
                          <label className="text-sm text-slate-600 font-medium mb-1 block">Rank / Designation</label>
                          <select className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-colors bg-white text-slate-800" value={facultyForm.designation} onChange={e => setFacultyForm({...facultyForm, designation: e.target.value})} required>
                             <option value="assistant">Assistant Professor</option>
                             <option value="associate">Associate Professor</option>
                             <option value="professor">Professor</option>
                          </select>
                        </div>
                      </div>
                    )}

                    {/* EXAMS FORM */}
                    {activeTab === 'exams' && (
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-sm text-slate-600 font-medium mb-1 block">Subject Code</label>
                          <input type="text" required className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-colors bg-white text-slate-800" value={examForm.subject_code} onChange={e => setExamForm({...examForm, subject_code: e.target.value.toUpperCase()})} />
                        </div>
                        <div>
                          <label className="text-sm text-slate-600 font-medium mb-1 block">Subject Title</label>
                          <input type="text" required className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-colors bg-white text-slate-800" value={examForm.subject_name} onChange={e => setExamForm({...examForm, subject_name: e.target.value})} />
                        </div>
                        <div className="col-span-2">
                          <label className="text-sm text-slate-600 font-medium mb-1 block">Exam Date</label>
                          <input type="date" required className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-colors bg-white text-slate-800" value={examForm.date} onChange={e => setExamForm({...examForm, date: e.target.value})} />
                        </div>
                        <div>
                          <label className="text-sm text-slate-600 font-medium mb-1 block">Start Time (HH:MM)</label>
                          <input type="time" required className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-colors bg-white text-slate-800" value={examForm.start_time} onChange={e => setExamForm({...examForm, start_time: e.target.value})} />
                        </div>
                        <div>
                          <label className="text-sm text-slate-600 font-medium mb-1 block">End Time (HH:MM)</label>
                          <input type="time" required className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-colors bg-white text-slate-800" value={examForm.end_time} onChange={e => setExamForm({...examForm, end_time: e.target.value})} />
                        </div>
                        <div className="col-span-2">
                          <label className="text-sm text-slate-600 font-medium mb-1 block">Offering Department</label>
                          <input type="text" className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-colors bg-white text-slate-800" value={examForm.department} onChange={e => setExamForm({...examForm, department: e.target.value})} />
                        </div>
                        <div>
                          <label className="text-sm text-slate-600 font-medium mb-1 block">Year</label>
                          <input type="number" min="1" max="5" className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-colors bg-white text-slate-800" value={examForm.year} onChange={e => setExamForm({...examForm, year: e.target.value})} />
                        </div>
                        <div>
                          <label className="text-sm text-slate-600 font-medium mb-1 block">Semester</label>
                          <input type="number" min="1" max="10" className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-colors bg-white text-slate-800" value={examForm.semester} onChange={e => setExamForm({...examForm, semester: e.target.value})} />
                        </div>
                      </div>
                    )}

                    <div className="pt-4 border-t border-slate-200">
                      <button type="submit" disabled={loading} className="bg-amber-600 hover:bg-amber-700 text-white w-full py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-colors">
                        {loading ? 'Adding to System...' : 'Commit Manual Entry'}
                      </button>
                    </div>
                 </form>
               </div>
             )}
          </div>

        </div>
      </div>
    </div>
  );
};

export default DataIngestion;

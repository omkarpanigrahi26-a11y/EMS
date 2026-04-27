import { useState, useEffect, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import api from '../../services/api';
import { handleError, handleSuccess, formatDate, formatTime } from '../../utils/helpers';
import Card from '../../components/common/Card';
import Table from '../../components/common/Table';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import { UploadCloud, Plus, Trash2, Calendar as CalIcon } from 'lucide-react';

const Schedule = () => {
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Modals
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    subject_id: '', date: '', start_time: '', end_time: '', 
    department: '', year: '', semester: '', student_count: ''
  });

  const fetchExams = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/schedules');
      if (res.success) setExams(res.exams);
    } catch (err) {
      handleError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchExams(); }, [fetchExams]);

  // Dropzone for CSV
  const onDrop = async (acceptedFiles) => {
    const file = acceptedFiles[0];
    if (!file) return;

    const data = new FormData();
    data.append('file', file);

    try {
      setUploading(true);
      const res = await api.post('/schedules/upload-csv', data, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (res.success) {
        handleSuccess(`Successfully imported ${res.results.created} exams.`);
        if (res.results.errors.length > 0) {
          handleError({ message: `${res.results.errors.length} rows failed to import.` });
        }
        fetchExams();
        setIsUploadOpen(false);
      }
    } catch (err) {
      handleError(err);
    } finally {
      setUploading(false);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ 
    onDrop, accept: { 'text/csv': ['.csv'] }, maxFiles: 1 
  });

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this exam?')) return;
    try {
      const res = await api.delete(`/schedules/${id}`);
      if (res.success) {
        handleSuccess('Exam deleted');
        fetchExams();
      }
    } catch (err) { handleError(err); }
  };

  const columns = [
    { header: 'Subject Code', accessor: 'subject_code', className: 'font-mono' },
    { header: 'Subject Name', accessor: 'subject_name', className: 'font-medium' },
    { header: 'Date', render: (row) => formatDate(row.date) },
    { header: 'Time', render: (row) => `${formatTime(row.start_time)} - ${formatTime(row.end_time)}` },
    { header: 'Students', accessor: 'student_count', className: 'text-center' },
    { header: 'Invigilators Needed', accessor: 'required_invigilators', className: 'text-center font-bold text-slate-700' },
    { 
      header: 'Status', 
      render: (row) => (
        <span className={`badge ${
          row.status === 'scheduled' ? 'badge-yellow' : 
          row.status === 'completed' ? 'badge-green' : 'badge-gray'
        }`}>
          {row.status}
        </span>
      )
    },
    {
      header: 'Actions',
      render: (row) => (
        <button onClick={() => handleDelete(row.id)} className="p-1.5 text-slate-400 hover:text-red-500 rounded bg-slate-50 hover:bg-red-50 transition-colors">
          <Trash2 size={16} />
        </button>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Exam Schedule</h1>
          <p className="text-sm text-slate-500 mt-1">Manage dates, times, and subject mapping</p>
        </div>
        <div className="flex gap-3">
          <Button variant="secondary" icon={UploadCloud} onClick={() => setIsUploadOpen(true)}>
            Import CSV
          </Button>
          <Button icon={Plus} onClick={() => setIsAddOpen(true)}>
            Add Manual
          </Button>
        </div>
      </div>

      <Card className="p-0 overflow-hidden">
        <Table columns={columns} data={exams} isLoading={loading} emptyMessage="No exams scheduled yet." />
      </Card>

      {/* CSV Upload Modal */}
      <Modal isOpen={isUploadOpen} onClose={() => !uploading && setIsUploadOpen(false)} title="Import Schedule CSV">
        <div 
          {...getRootProps()} 
          className={`mt-4 border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
            isDragActive ? 'border-primary bg-primary/5' : 'border-slate-300 hover:border-primary/50'
          }`}
        >
          <input {...getInputProps()} />
          <UploadCloud className="mx-auto text-slate-400 mb-3" size={32} />
          {uploading ? (
            <p className="text-sm text-slate-600 font-medium">Uploading and processing...</p>
          ) : isDragActive ? (
            <p className="text-sm text-primary font-medium">Drop the CSV file here...</p>
          ) : (
            <div>
              <p className="text-sm text-slate-700 font-medium">Drag & drop an exams.csv file here</p>
              <p className="text-xs text-slate-500 mt-1">or click to browse files</p>
            </div>
          )}
        </div>
        <div className="mt-4 bg-slate-50 p-3 rounded text-xs text-slate-600 font-mono">
          Required columns: subject_code, subject_name, date (YYYY-MM-DD), start_time, end_time, department, year, semester
        </div>
      </Modal>

      {/* Manual Add Placeholder */}
      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Manual Exam Entry">
        <div className="text-center py-8 text-slate-500 text-sm">
          <CalIcon className="mx-auto mb-3 opacity-50" size={32} />
          <p>Manual entry form goes here.</p>
          <p>For MVP, please use the CSV bulk upload feature.</p>
        </div>
      </Modal>
    </div>
  );
};

export default Schedule;

import { useState, useEffect, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import api from '../../services/api';
import { handleError, handleSuccess } from '../../utils/helpers';
import Card from '../../components/common/Card';
import Table from '../../components/common/Table';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import { UploadCloud, Users as UsersIcon, Search } from 'lucide-react';

const Students = () => {
  const [stats, setStats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [uploading, setUploading] = useState(false);

  const fetchStats = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/students/stats');
      if (res.success) setStats(res.stats);
    } catch (err) {
      handleError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchStats(); }, [fetchStats]);

  const onDrop = async (acceptedFiles) => {
    const file = acceptedFiles[0];
    if (!file) return;

    const data = new FormData();
    data.append('file', file);

    try {
      setUploading(true);
      const res = await api.post('/students/upload-csv', data, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (res.success) {
        handleSuccess(`Imported ${res.imported} student records`);
        fetchStats();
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

  const columns = [
    { header: 'Subject Code', accessor: 'subject_code', className: 'font-mono font-medium text-slate-700' },
    { header: 'Total Students', accessor: 'student_count', className: 'text-center' },
    { 
      header: 'Required Invigilators', 
      className: 'text-center',
      render: (row) => (
        <span className="inline-flex items-center justify-center bg-blue-50 text-blue-700 font-bold w-8 h-8 rounded-full border border-blue-100">
          {row.required_invigilators}
        </span>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Student Data</h1>
          <p className="text-sm text-slate-500 mt-1">Manage enrollments and requirement calculations (ratio 1:35)</p>
        </div>
        <Button variant="secondary" icon={UploadCloud} onClick={() => setIsUploadOpen(true)}>
          Import CSV
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card title="Subject-wise Enrollments">
            <Table columns={columns} data={stats} isLoading={loading} emptyMessage="No student data available." />
          </Card>
        </div>

        <div className="lg:col-span-1 space-y-4">
          <Card title="Database Overview">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center text-emerald-600">
                <UsersIcon size={24} />
              </div>
              <div>
                <p className="text-3xl font-bold text-slate-800">
                  {stats.reduce((acc, curr) => acc + (curr.student_count || 0), 0)}
                </p>
                <p className="text-sm font-medium text-slate-500">Total Registered Students</p>
              </div>
            </div>
          </Card>

          <Card title="Find Student">
            <div className="relative">
              <Search className="absolute left-3 top-3.5 text-slate-400" size={18} />
              <input 
                type="text" 
                placeholder="Search by Roll No or Name..." 
                className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-primary text-sm"
              />
            </div>
            <p className="text-xs text-slate-400 mt-3 text-center">Press Enter to search individual records</p>
          </Card>
        </div>
      </div>

      {/* Upload Modal */}
      <Modal isOpen={isUploadOpen} onClose={() => !uploading && setIsUploadOpen(false)} title="Import Student CSV">
        <div 
          {...getRootProps()} 
          className={`mt-4 border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
            isDragActive ? 'border-primary bg-primary/5' : 'border-slate-300 hover:border-primary/50'
          }`}
        >
          <input {...getInputProps()} />
          <UploadCloud className="mx-auto text-slate-400 mb-3" size={32} />
          {uploading ? (
            <p className="text-sm text-slate-600 font-medium">Processing records...</p>
          ) : isDragActive ? (
            <p className="text-sm text-primary font-medium">Drop file...</p>
          ) : (
            <div>
              <p className="text-sm text-slate-700 font-medium">Drag & drop a students.csv file here</p>
              <p className="text-xs text-slate-500 mt-1">or click to browse</p>
            </div>
          )}
        </div>
        <div className="mt-4 bg-slate-50 p-3 rounded text-xs text-slate-600 font-mono">
          Columns: roll_number, name, email, subject_code, department, year, semester
        </div>
      </Modal>
    </div>
  );
};

export default Students;

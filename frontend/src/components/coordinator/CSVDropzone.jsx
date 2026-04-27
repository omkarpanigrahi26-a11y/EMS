import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { UploadCloud, File, AlertCircle, CheckCircle } from 'lucide-react';
import Button from '../common/Button';

const CSVDropzone = ({ onUpload, loading }) => {
  const [file, setFile] = useState(null);

  const onDrop = useCallback(acceptedFiles => {
    if (acceptedFiles.length > 0) {
      setFile(acceptedFiles[0]);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'text/csv': ['.csv'] },
    maxFiles: 1
  });

  const handleUpload = () => {
    if (file) {
      onUpload(file);
      setFile(null); // reset after upload trigger
    }
  };

  return (
    <div className="w-full">
      <div 
        {...getRootProps()} 
        className={`border-2 border-dashed rounded-2xl flex flex-col items-center justify-center p-12 transition-all cursor-pointer ${
          isDragActive 
            ? 'border-emerald-500 bg-emerald-50' 
            : 'border-slate-300 bg-slate-50 hover:bg-slate-100 hover:border-slate-400'
        }`}
      >
        <input {...getInputProps()} />
        <UploadCloud size={48} className={isDragActive ? 'text-emerald-600' : 'text-slate-400 mb-4'} />
        {isDragActive ? (
          <p className="text-emerald-700 font-medium tracking-wide mt-4">Drop the CSV file here ...</p>
        ) : (
          <div className="text-center">
            <p className="text-slate-700 font-medium">Drag & drop a CSV file here, or click to select</p>
            <p className="text-sm text-slate-500 mt-1">Only .csv files up to 5MB are supported.</p>
          </div>
        )}
      </div>

      {file && (
        <div className="mt-4 p-4 bg-white rounded-xl shadow-sm border border-emerald-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <File className="text-emerald-600" />
            <div>
              <p className="text-sm font-medium text-slate-800">{file.name}</p>
              <p className="text-xs text-slate-500">{(file.size / 1024).toFixed(1)} KB</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setFile(null)} disabled={loading}>
              Change
            </Button>
            <button 
              onClick={handleUpload} 
              disabled={loading}
              className="btn-primary"
            >
              {loading ? 'Uploading...' : 'Process File'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default CSVDropzone;

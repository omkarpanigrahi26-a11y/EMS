import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { toast } from 'react-toastify';
import CSVDropzone from '../../components/coordinator/CSVDropzone';
import { LayoutGrid, AlertTriangle, CheckCircle, Search } from 'lucide-react';

const ROOM_REGEX = /^([A-Z])-([0-9])([0-9]{2})$/;

const RoomManagement = () => {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  
  // Manual Entry States
  const [rawCode, setRawCode] = useState('');
  const [capacity, setCapacity] = useState('');
  
  // Filter States
  const [filterBlock, setFilterBlock] = useState('All');
  const [filterFloor, setFilterFloor] = useState('All');

  const fetchRooms = async () => {
    setLoading(true);
    try {
      const res = await api.get('/coordinator/rooms');
      if (res.success) setRooms(res.rooms);
    } catch (err) {
      toast.error('Failed to load rooms');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchRooms(); }, []);

  const isCodeValid = rawCode.length === 0 || ROOM_REGEX.test(rawCode);

  const handleManualAdd = async (e) => {
    e.preventDefault();
    if (!ROOM_REGEX.test(rawCode)) {
      toast.error('Invalid format! Must be [Block]-[Floor][Room] (e.g. N-510)');
      return;
    }
    
    setLoading(true);
    try {
      const res = await api.post('/coordinator/rooms', { raw_code: rawCode, capacity });
      if (res.success) {
        toast.success(`Room ${rawCode} added successfully!`);
        setRawCode('');
        setCapacity('');
        fetchRooms();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add room.');
    } finally {
      setLoading(false);
    }
  };

  const handleCSVUpload = async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    
    setUploading(true);
    try {
      const res = await api.post('/coordinator/rooms/ingest', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (res.success) {
        toast.success(res.message);
        fetchRooms();
      }
    } catch (err) {
      if (err.response?.data?.errors) {
        err.response.data.errors.forEach(e => toast.error(e));
      } else {
        toast.error('CSV Upload failed.');
      }
    } finally {
      setUploading(false);
    }
  };

  const filteredRooms = rooms.filter(room => {
    if (filterBlock !== 'All' && room.block !== filterBlock) return false;
    if (filterFloor !== 'All' && room.floor.toString() !== filterFloor) return false;
    return true;
  });

  const uniqueBlocks = [...new Set(rooms.map(r => r.block))].sort();
  const uniqueFloors = [...new Set(rooms.map(r => r.floor))].sort();

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-64px)] p-6 max-w-7xl mx-auto space-y-8">
      
      <div className="flex items-center gap-4">
        <div className="p-3 bg-white shadow-sm rounded-xl border border-slate-200 text-emerald-600">
          <LayoutGrid size={28} />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Room Management</h1>
          <p className="text-slate-500">Manage classroom catalog mapped by block and floor sequences.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Manual Entry Form */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col gap-4 border-t-4 border-t-emerald-500">
          <h2 className="text-lg font-bold text-slate-800">Manual Entry Registration</h2>
          
          <form className="flex-1 flex flex-col gap-4" onSubmit={handleManualAdd}>
            <div>
              <label className="text-sm text-slate-600 font-medium mb-1 block">Room Code String</label>
              <div className="relative">
                <input 
                  type="text" 
                  value={rawCode}
                  onChange={(e) => setRawCode(e.target.value.toUpperCase())}
                  placeholder="e.g. N-510"
                  required
                  className={`w-full px-4 py-2 border rounded-lg focus:ring-2 outline-none transition-colors ${!isCodeValid ? 'border-red-300 focus:ring-red-500/20' : (rawCode.length > 0 ? 'border-emerald-300 focus:ring-emerald-500/20' : 'border-slate-300 focus:ring-emerald-500/20')} bg-slate-50 text-slate-800`}
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                   {rawCode.length > 0 && (
                     isCodeValid ? <CheckCircle size={18} className="text-emerald-500" /> : <AlertTriangle size={18} className="text-red-500" />
                   )}
                </div>
              </div>
              {!isCodeValid && <p className="text-xs text-red-500 mt-1">Requires standard format: [Block]-[Floor][Room]</p>}
            </div>
            
            <div>
              <label className="text-sm text-slate-600 font-medium mb-1 block">Student Seating Capacity</label>
              <input 
                type="number" 
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                placeholder="e.g. 60"
                required
                min="1"
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500/20 outline-none transition-colors bg-slate-50 text-slate-800"
              />
            </div>
            
            <button 
              type="submit" 
              disabled={loading || !isCodeValid || rawCode.length === 0}
              className="mt-4 bg-emerald-600 hover:bg-emerald-700 text-white w-full flex justify-center py-2.5 rounded-lg font-bold disabled:opacity-50 transition-colors"
            >
              Commit Validation & Add Room
            </button>
          </form>
        </div>

        {/* CSV Upload */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col gap-4">
          <h2 className="text-lg font-bold text-slate-800">Batch Bulk Upload</h2>
          <p className="text-sm text-slate-500 mb-4">Required CSV format: <code className="bg-slate-100 px-1 py-0.5 rounded text-emerald-600 border border-slate-200">room_code</code>, <code className="bg-slate-100 px-1 py-0.5 rounded text-emerald-600 border border-slate-200">capacity</code></p>
          <CSVDropzone onUpload={handleCSVUpload} loading={uploading} />
        </div>
      </div>

      {/* Directory Table */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-0 overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap gap-4 justify-between items-center bg-slate-50">
          <h2 className="text-lg font-bold text-slate-800">Classroom Directory ({filteredRooms.length})</h2>
          
          <div className="flex gap-4">
            <div className="flex items-center gap-2">
              <span className="text-sm text-slate-600">Block:</span>
              <select className="px-3 py-1.5 border border-slate-300 rounded-lg bg-white text-sm text-slate-800 outline-none" value={filterBlock} onChange={e => setFilterBlock(e.target.value)}>
                <option value="All">All</option>
                {uniqueBlocks.map(b => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-slate-600">Floor:</span>
              <select className="px-3 py-1.5 border border-slate-300 rounded-lg bg-white text-sm text-slate-800 outline-none" value={filterFloor} onChange={e => setFilterFloor(e.target.value)}>
                <option value="All">All</option>
                {uniqueFloors.map(f => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Room Code</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Block</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Floor / Room</th>
                <th className="px-6 py-3 text-center text-xs font-semibold text-slate-500 uppercase tracking-wider">Capacity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredRooms.map(room => (
                <tr key={room.id} className="hover:bg-slate-50 transition-colors group">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-emerald-600 font-bold font-mono text-base">{room.raw_code}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-slate-800 font-medium">{room.block}</span>
                    <span className="text-slate-500 text-sm ml-2">({room.block_name})</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex flex-col">
                      <span className="text-slate-700 font-medium">Level {room.floor}</span>
                      <span className="text-xs text-slate-500">Node {room.room_number.toString().padStart(2, '0')}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-center">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 border border-emerald-200">{room.capacity}</span>
                  </td>
                </tr>
              ))}
              {filteredRooms.length === 0 && (
                <tr><td colSpan="4" className="px-6 py-8 text-center text-slate-500">No rooms match filter criteria.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default RoomManagement;

import { useState, useEffect } from 'react';
import api from '../../services/api';
import Card from '../../components/common/Card';
import Table from '../../components/common/Table';
import Loader from '../../components/common/Loader';
import { formatDate, formatTime } from '../../utils/helpers';
import { Calendar as CalendarIcon, Filter } from 'lucide-react';

const Duties = () => {
  const [duties, setDuties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('upcoming'); // 'all', 'past', 'upcoming'

  useEffect(() => {
    const fetchDuties = async () => {
      try {
        const res = await api.get('/allocation/faculty/me');
        if (res.success) setDuties(res.duties || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchDuties();
  }, []);

  const now = new Date();
  now.setHours(0,0,0,0);

  const filteredDuties = (duties || []).filter(d => {
    if (!d.exam) return false;
    const examDate = new Date(d.exam.date);
    if (filter === 'upcoming') return examDate >= now;
    if (filter === 'past') return examDate < now;
    return true; // all
  });

  const columns = [
    { 
      header: 'Exam Date', 
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-800">{formatDate(row.exam?.date)}</p>
          <p className="text-xs text-slate-500 mt-0.5">{formatTime(row.exam?.start_time)} - {formatTime(row.exam?.end_time)}</p>
        </div>
      )
    },
    { 
      header: 'Subject details', 
      render: (row) => (
        <div>
          <p className="font-bold text-slate-700">{row.exam?.subject?.name}</p>
          <p className="text-xs text-slate-500 font-mono mt-0.5">{row.exam?.subject?.code} &bull; {row.exam?.department}</p>
        </div>
      )
    },
    { header: 'Assigned Role', accessor: 'role', className: 'capitalize text-center font-medium' },
    { 
      header: 'Status', 
      render: (row) => (
        <span className={`badge ${
          new Date(row.exam?.date) < now ? 'badge-gray' :
          row.status === 'confirmed' ? 'badge-green' : 'badge-yellow'
        }`}>
          {new Date(row.exam?.date) < now ? 'Completed' : row.status}
        </span>
      ),
      className: 'text-right'
    }
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">My Duties</h1>
          <p className="text-sm text-slate-500 mt-1">Complete invigilation schedule history</p>
        </div>
      </div>

      <Card className="p-0 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2 text-slate-600 font-medium text-sm">
            <Filter size={18} /> Filter List:
          </div>
          <div className="flex bg-white rounded-lg border border-slate-200 p-1">
            <button 
              onClick={() => setFilter('all')}
              className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors ${filter === 'all' ? 'bg-primary text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50'}`}
            >All</button>
            <button 
              onClick={() => setFilter('upcoming')}
              className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors ${filter === 'upcoming' ? 'bg-primary text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50'}`}
            >Upcoming</button>
            <button 
              onClick={() => setFilter('past')}
              className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors ${filter === 'past' ? 'bg-primary text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50'}`}
            >Past</button>
          </div>
        </div>

        {loading ? (
          <Loader />
        ) : filteredDuties.length === 0 ? (
          <div className="text-center py-20">
            <CalendarIcon className="mx-auto text-slate-300 mb-4" size={48} />
            <p className="text-slate-500 font-medium">No duties found for the selected filter.</p>
          </div>
        ) : (
          <Table columns={columns} data={filteredDuties} />
        )}
      </Card>
    </div>
  );
};

export default Duties;

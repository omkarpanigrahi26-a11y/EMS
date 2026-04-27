import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import ROUTES from '../../config/routes';
import api from '../../services/api';
import Card from '../../components/common/Card';
import Loader from '../../components/common/Loader';
import { Calendar, Briefcase, CheckSquare, Clock } from 'lucide-react';
import { formatDate, formatTime } from '../../utils/helpers';

const FacultyDashboard = () => {
  const [duties, setDuties] = useState([]);
  const [loading, setLoading] = useState(true);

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

  if (loading) return <Loader fullScreen />;

  const upcomingDuties = (duties || []).filter(d => d.exam && new Date(d.exam.date) >= new Date(new Date().setHours(0,0,0,0)));
  const nextDuty = upcomingDuties[0]; // Arrays are ordered by date from backend

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Faculty Hub</h1>
          <p className="text-sm text-slate-500 mt-1">Your upcoming invigilation schedule and preferences</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        <Card className="stat-card border-l-4 border-l-primary pt-5">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-slate-500 mb-1">Upcoming Duties</p>
              <h3 className="text-3xl font-bold text-slate-800">{upcomingDuties.length}</h3>
            </div>
            <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
              <Clock size={24} />
            </div>
          </div>
        </Card>

        <Card className="stat-card border-l-4 border-l-emerald-500 pt-5">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-slate-500 mb-1">Total Assigned</p>
              <h3 className="text-3xl font-bold text-slate-800">{duties.length}</h3>
            </div>
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
              <Briefcase size={24} />
            </div>
          </div>
        </Card>

        <div className="grid grid-cols-2 gap-4 lg:col-span-1">
          <Link to={ROUTES.FACULTY_DUTIES} className="group rounded-xl border border-slate-200 bg-white p-4 hover:shadow-md transition-shadow flex flex-col items-center justify-center text-center">
            <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center mb-2 text-slate-600 group-hover:bg-primary group-hover:text-white transition-colors">
              <Calendar size={20} />
            </div>
            <span className="text-sm font-medium text-slate-700">Full Schedule</span>
          </Link>
          <Link to={ROUTES.FACULTY_PREFERENCES} className="group rounded-xl border border-slate-200 bg-white p-4 hover:shadow-md transition-shadow flex flex-col items-center justify-center text-center">
            <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center mb-2 text-slate-600 group-hover:bg-primary group-hover:text-white transition-colors">
              <CheckSquare size={20} />
            </div>
            <span className="text-sm font-medium text-slate-700">Preferences</span>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card title="Your Next Duty" className="lg:col-span-1 border-2 border-primary/20 bg-blue-50/20">
          {!nextDuty ? (
            <div className="text-center py-10 text-slate-500">
              <Calendar className="mx-auto mb-3 opacity-30" size={32} />
              <p>No upcoming duties assigned.</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-white p-4 rounded-lg border border-slate-100 shadow-sm">
                <p className="text-xs font-bold text-primary uppercase tracking-wider mb-1">{nextDuty.exam?.subject?.code}</p>
                <h4 className="text-lg font-bold text-slate-800">{nextDuty.exam?.subject?.name}</h4>
                <p className="text-sm text-slate-500 mt-1">{nextDuty.exam?.department}</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-white p-3 rounded-lg border border-slate-100 text-center">
                  <p className="text-xs text-slate-500 mb-1">Date</p>
                  <p className="font-semibold text-slate-800">{formatDate(nextDuty.exam?.date)}</p>
                </div>
                <div className="bg-white p-3 rounded-lg border border-slate-100 text-center">
                  <p className="text-xs text-slate-500 mb-1">Time</p>
                  <p className="font-semibold text-slate-800 text-sm">
                    {formatTime(nextDuty.exam?.start_time)}
                  </p>
                </div>
              </div>

              <div className="bg-amber-50 border border-amber-100 p-3 rounded-lg text-amber-800 text-sm flex gap-2">
                <div className="mt-0.5"><Clock size={16} /></div>
                <p>Please report 15 minutes prior to the exam start time.</p>
              </div>
            </div>
          )}
        </Card>

        <Card title="Quick Overview" className="lg:col-span-2">
          <div className="space-y-3">
            {upcomingDuties.slice(0, 4).map(duty => (
              <div key={duty.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100 hover:border-primary/30 transition-colors">
                <div>
                  <h4 className="font-bold text-slate-800">{duty.exam?.subject?.name}</h4>
                  <div className="flex gap-4 text-sm text-slate-500 mt-1">
                    <span className="font-mono bg-white px-2 py-0.5 border border-slate-200 rounded">{duty.exam?.subject?.code}</span>
                    <span>Role: <span className="capitalize">{duty.role}</span></span>
                  </div>
                </div>
                <div className="mt-3 sm:mt-0 text-left sm:text-right">
                  <p className="font-semibold text-slate-700">{formatDate(duty.exam?.date)}</p>
                  <p className="text-sm text-slate-500">{formatTime(duty.exam?.start_time)} - {formatTime(duty.exam?.end_time)}</p>
                </div>
              </div>
            ))}
            {upcomingDuties.length === 0 && (
              <p className="text-slate-500 text-center py-8">Your schedule is clear.</p>
            )}
            {upcomingDuties.length > 4 && (
              <Link to={ROUTES.FACULTY_DUTIES} className="block text-center text-sm font-medium text-primary hover:underline mt-4">
                View all duties &rarr;
              </Link>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};

export default FacultyDashboard;

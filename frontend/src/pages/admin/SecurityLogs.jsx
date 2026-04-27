import { useState, useEffect } from 'react';
import api from '../../services/api';
import { Activity, ShieldAlert, UserPlus, FileEdit, Clock } from 'lucide-react';
import { toast } from 'react-toastify';

const SecurityLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const response = await api.get('/admin/logs');
        if (response.success) {
          setLogs(response.logs);
        }
      } catch (err) {
        toast.error('Failed to load security logs');
      } finally {
        setLoading(false);
      }
    };
    fetchLogs();
  }, []);

  const getActionIcon = (action) => {
    if (action === 'CREATE_USER') return <UserPlus size={16} className="text-blue-600" />;
    if (action === 'REVOKE_ACCESS') return <ShieldAlert size={16} className="text-red-600" />;
    if (action === 'EXAM_OVERRIDE') return <FileEdit size={16} className="text-amber-600" />;
    return <Activity size={16} className="text-emerald-600" />;
  };

  const getActionBg = (action) => {
    if (action === 'CREATE_USER') return 'bg-blue-100 ring-4 ring-white';
    if (action === 'REVOKE_ACCESS') return 'bg-red-100 ring-4 ring-white';
    if (action === 'EXAM_OVERRIDE') return 'bg-amber-100 ring-4 ring-white';
    return 'bg-emerald-100 ring-4 ring-white';
  };

  const formatActionMessage = (log) => {
    const actorName = log.user ? log.user.name : 'System';
    const actorRole = log.user ? log.user.role.toUpperCase() : 'SYS';
    
    switch (log.action) {
      case 'CREATE_USER':
        return (
          <span>
            <span className="font-semibold text-slate-800">{actorName} [{actorRole}]</span> created a new <span className="font-medium text-slate-700 capitalize">{log.details?.role || 'user'}</span> account for <span className="text-blue-600">{log.details?.email || 'unknown'}</span>
          </span>
        );
      case 'REVOKE_ACCESS':
        return (
          <span>
            <span className="font-semibold text-slate-800">{actorName} [{actorRole}]</span> <span className="text-red-600 font-medium">revoked access</span> for user <span className="text-slate-600">{log.details?.email || 'unknown'}</span>
          </span>
        );
      case 'EXAM_OVERRIDE':
        return (
          <span>
            <span className="font-semibold text-slate-800">{actorName} [{actorRole}]</span> forced an override on exam <span className="text-amber-600">#{log.targetId}</span>
          </span>
        );
      default:
        return (
          <span>
            <span className="font-semibold text-slate-800">{actorName}</span> performed <span className="font-medium">{log.action}</span>
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex justify-between items-end border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-3">
            <ShieldAlert className="text-slate-400" size={32} />
            System Security Logs
          </h1>
          <p className="text-slate-500 mt-2">Chronological audit trail of all administrative and override actions.</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8">
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-slate-600"></div>
          </div>
        ) : logs.length === 0 ? (
          <div className="text-center py-12">
            <Activity className="mx-auto text-slate-300 mb-3" size={48} />
            <h3 className="text-lg font-medium text-slate-800">No security logs</h3>
            <p className="text-slate-500 mt-1">System actions will appear here in chronological order.</p>
          </div>
        ) : (
          <div className="flow-root">
            <ul className="-mb-8">
              {logs.map((log, logIdx) => (
                <li key={log.id}>
                  <div className="relative pb-8">
                    {logIdx !== logs.length - 1 ? (
                      <span className="absolute top-4 left-4 -ml-px h-full w-0.5 bg-slate-200" aria-hidden="true" />
                    ) : null}
                    <div className="relative flex space-x-4">
                      <div>
                        <span className={`h-8 w-8 rounded-full flex items-center justify-center ${getActionBg(log.action)}`}>
                          {getActionIcon(log.action)}
                        </span>
                      </div>
                      <div className="flex min-w-0 flex-1 justify-between space-x-4 pt-1.5">
                        <div>
                          <p className="text-sm text-slate-600">
                            {formatActionMessage(log)}
                          </p>
                        </div>
                        <div className="whitespace-nowrap text-right text-xs text-slate-400 flex items-center gap-1.5 font-medium">
                          <Clock size={12} />
                          <time dateTime={log.createdAt}>
                            {new Date(log.createdAt).toLocaleString()}
                          </time>
                        </div>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

export default SecurityLogs;

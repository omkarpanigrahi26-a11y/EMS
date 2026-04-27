import { useState, useEffect } from 'react';
import api from '../../services/api';
import { handleError, handleSuccess, formatDate } from '../../utils/helpers';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Table from '../../components/common/Table';
import { Send, Clock, Mail } from 'lucide-react';

const Notifications = () => {
  const [sending, setSending] = useState(false);
  const [prefs, setPrefs] = useState([]);
  const [loading, setLoading] = useState(true);

  // Custom email form
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [recipients, setRecipients] = useState('');

  useEffect(() => {
    const fetchPrefs = async () => {
      try {
        const res = await api.get('/notifications/preferences');
        if (res.success) setPrefs(res.preferences || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchPrefs();
  }, []);

  const handleSendReminders = async () => {
    if (!window.confirm('Send reminders to all faculty assigned for tomorrow\'s exams?')) return;
    try {
      setSending(true);
      const res = await api.post('/notifications/send-reminders');
      if (res.success) handleSuccess(res.message || `Reminders sent to ${res.sent} faculty`);
    } catch (err) {
      handleError(err);
    } finally {
      setSending(false);
    }
  };

  const handleCustomSend = async (e) => {
    e.preventDefault();
    if (!subject || !message || !recipients) return;
    try {
      setSending(true);
      const emailList = recipients.split(',').map(e => e.trim()).filter(Boolean);
      const res = await api.post('/notifications/custom', { recipients: emailList, subject, message });
      if (res.success) {
        handleSuccess(`Email sent to ${res.sent} recipients`);
        setSubject(''); setMessage(''); setRecipients('');
      }
    } catch (err) {
      handleError(err);
    } finally {
      setSending(false);
    }
  };

  const prefColumns = [
    { header: 'Date Submitted', render: (row) => formatDate(row.submitted_at) },
    { header: 'Faculty Name', render: (row) => <span className="font-semibold text-slate-800">{row.users?.name}</span> },
    { header: 'Preferred Exam', render: (row) => `${row.exams?.subjects?.name} (${row.exams?.subjects?.code})` },
    { header: 'Exam Date', render: (row) => formatDate(row.exams?.date) }
  ];

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Communication & Preferences</h1>
          <p className="text-sm text-slate-500 mt-1">Manage duty reminders, custom notifications, and faculty requests</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Automated Reminders" className="border-l-4 border-l-amber-400">
          <div className="text-center py-6">
            <div className="w-16 h-16 bg-amber-50 rounded-full flex items-center justify-center mx-auto mb-4 text-amber-500">
              <Clock size={32} />
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-2">24h Pre-Exam Reminders</h3>
            <p className="text-slate-600 text-sm mb-6 max-w-sm mx-auto">
              Manually trigger the daily reminder email blast. This will notify all faculty members who have an invigilation duty scheduled for tomorrow.
            </p>
            <Button onClick={handleSendReminders} isLoading={sending} icon={Send} className="px-8">
              Send Reminders Now
            </Button>
          </div>
        </Card>

        <Card title="Custom Notification" className="border-l-4 border-l-blue-500">
          <form onSubmit={handleCustomSend} className="space-y-4">
            <Input
              label="Recipients (comma separated emails)"
              type="text"
              placeholder="faculty1@mitadt.edu, faculty2@mitadt.edu"
              value={recipients}
              onChange={(e) => setRecipients(e.target.value)}
              required
            />
            <Input
              label="Subject"
              type="text"
              placeholder="Important Update regarding Exam Schedule"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
            />
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-slate-700">Message Body</label>
              <textarea
                required
                rows={4}
                className="input"
                placeholder="Write your email content here..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </div>
            <Button type="submit" isLoading={sending} icon={Mail} className="w-full justify-center">
              Send Custom Email
            </Button>
          </form>
        </Card>
      </div>

      <Card title="Faculty Exam Preferences Log">
        <p className="text-sm text-slate-500 mb-4">
          Shows all preferred slots submitted by faculty. Smart allocation algorithm prioritizes these implicitly.
        </p>
        <Table columns={prefColumns} data={prefs} isLoading={loading} emptyMessage="No preferences submitted yet." />
      </Card>
    </div>
  );
};

export default Notifications;

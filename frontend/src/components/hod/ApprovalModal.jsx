import React, { useState } from 'react';
import { X, Send, AlertCircle } from 'lucide-react';

const ApprovalModal = ({ isOpen, onClose, onConfirm, loading }) => {
  const [notes, setNotes] = useState('');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-slate-50">
          <h3 className="text-xl font-bold text-slate-800">Request Revision</h3>
          <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-full transition-colors">
            <X size={20} className="text-slate-500" />
          </button>
        </div>

        <div className="p-6">
          <div className="flex items-start gap-3 p-4 bg-blue-50 border border-blue-100 rounded-xl mb-6 text-blue-800 text-sm">
            <AlertCircle className="mt-0.5 flex-shrink-0" size={18} />
            <p>Your feedback will be sent directly to the Exam Coordinator. The current schedule will be marked as "Needs Revision" and won't be published until re-reviewed.</p>
          </div>

          <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">
            Revision Notes / Feedback
          </label>
          <textarea
            className="w-full bg-white border border-gray-200 rounded-xl p-4 text-slate-800 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all min-h-[120px]"
            placeholder="Specify what needs to be changed (e.g., reassign Prof. X due to conflict, increase capacity in Block B...)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        <div className="p-6 bg-slate-50 border-t border-gray-100 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl font-semibold text-slate-600 hover:bg-slate-200 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() => onConfirm(notes)}
            disabled={loading || !notes.trim()}
            className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-lg shadow-blue-200 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            <Send size={18} />
            {loading ? 'Sending...' : 'Send Revision Request'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ApprovalModal;

import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { toast } from 'react-toastify';
import PhaseIndicator from '../../components/coordinator/PhaseIndicator';
import PreferenceToggle from '../../components/coordinator/PreferenceToggle';
import PreferenceReviewBoard from '../../components/coordinator/PreferenceReviewBoard';

const PreferenceEngine = () => {
  const [data, setData] = useState({ isOpen: false, exams: [] });
  const [loading, setLoading] = useState(true);

  const fetchStatus = async () => {
    try {
      const res = await api.get('/coordinator/preference-window');
      if (res.success) setData(res);
    } catch (err) {
      toast.error('Failed to load preference data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  const handleToggle = async (newState) => {
    setLoading(true);
    try {
      const res = await api.post('/coordinator/preference-window/toggle', { open: newState });
      if (res.success) {
        toast.success(`Preference window ${newState ? 'opened' : 'closed'}`);
        await fetchStatus();
      }
    } catch (err) {
      toast.error('Failed to toggle window');
      setLoading(false);
    }
  };

  return (
    <div className="bg-slate-50 min-h-full p-6">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-800 mb-4">Faculty Preference Engine (Phase 2)</h1>
        <PhaseIndicator currentPhase={2} />
      </div>

      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 mb-8 flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Preference Window Control</h2>
          <p className="text-sm text-slate-500 mt-1">
            {data.isOpen ? "The window is open. Faculty can submit preferences." : "The window is closed. Responses are locked."}
          </p>
        </div>
        <PreferenceToggle 
          isOpen={data.isOpen} 
          onToggle={handleToggle} 
          loading={loading} 
        />
      </div>

      {data.isOpen ? (
        <PreferenceReviewBoard />
      ) : (
        <div className="bg-white border border-slate-200 p-12 rounded-xl shadow-sm text-center">
          <div className="text-slate-400 mb-4 text-4xl">🔒</div>
          <h3 className="text-lg font-bold text-slate-800 mb-2">Window Closed</h3>
          <p className="text-slate-500">Open the preference window to start receiving and reviewing submissions from faculty.</p>
        </div>
      )}
    </div>
  );
};

export default PreferenceEngine;

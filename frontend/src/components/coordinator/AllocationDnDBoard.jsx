import React, { useState } from 'react';
import { UserPlus, ArrowRightLeft } from 'lucide-react';
import api from '../../services/api';
import { toast } from 'react-toastify';

const AllocationDnDBoard = ({ allocations, onUpdate }) => {
  // Simple grouping of allocations by room
  const roomsMap = {};
  allocations.forEach(alloc => {
    if (!alloc.classroom) return;
    const rId = alloc.classroom.id;
    if (!roomsMap[rId]) roomsMap[rId] = { room: alloc.classroom, faculty: [] };
    roomsMap[rId].faculty.push(alloc);
  });

  const [loadingId, setLoadingId] = useState(null);

  const simulateSwap = async (allocationId) => {
    setLoadingId(allocationId);
    // In a real DnD setup, we would capture the dragged faculty.
    // For this demonstration, we'll hit the API to simulate the UI state.
    toast.info("Select replacement faculty via modal (Simulated)");
    
    setTimeout(() => {
      setLoadingId(null);
    }, 1000);
  };

  return (
    <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {Object.values(roomsMap).map(group => (
        <div key={group.room.id} className="bg-slate-50 border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="flex justify-between items-center border-b border-slate-200 pb-2 mb-3">
            <h4 className="font-bold text-slate-700 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              Room {group.room.room_number}
            </h4>
            <span className="text-xs text-slate-500">Cap: {group.room.capacity}</span>
          </div>
          
          <div className="flex flex-col gap-2">
            {group.faculty.map(alloc => (
              <div 
                key={alloc.id} 
                className="flex items-center justify-between p-2 rounded-lg bg-white border border-slate-200 hover:border-emerald-300 transition-colors shadow-sm"
                title="Drag to swap (placeholder)"
              >
                <div>
                  <p className="text-sm font-medium text-emerald-700">{alloc.faculty?.name}</p>
                  <p className="text-xs text-slate-500 capitalize">{alloc.faculty?.designation} • {alloc.role}</p>
                </div>
                <button 
                  onClick={() => simulateSwap(alloc.id)}
                  disabled={loadingId === alloc.id}
                  className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 bg-slate-100 rounded-md transition-colors"
                >
                  <ArrowRightLeft size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

export default AllocationDnDBoard;

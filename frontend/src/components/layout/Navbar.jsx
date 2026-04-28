import { Menu, Bell } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

const Navbar = ({ toggleSidebar }) => {
  const { user } = useAuth();

  return (
    <header className="h-16 bg-white border-b border-stone-200/60 shadow-sm flex items-center justify-between px-4 sm:px-6 lg:px-8 z-10 sticky top-0 backdrop-blur-md bg-white/80">
      <div className="flex items-center gap-4">
        <button 
          onClick={toggleSidebar}
          className="lg:hidden p-2 -ml-2 rounded-xl text-stone-500 hover:text-stone-700 hover:bg-stone-100 transition-colors"
        >
          <Menu size={24} />
        </button>
        <h2 className="text-xl font-black text-stone-800 tracking-tight hidden sm:block">EMS Portal</h2>
      </div>

      <div className="flex items-center gap-4">
        <button className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 relative">
          <Bell size={20} />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
        </button>
        
        <div className="flex items-center gap-3">
          <div className="hidden sm:block text-right">
            <p className="text-sm font-bold text-stone-800">{user?.name}</p>
            <p className="text-[10px] text-stone-400 font-black uppercase tracking-widest leading-none">{user?.role}</p>
          </div>
          <div className="h-10 w-10 rounded-2xl bg-orange-50 flex items-center justify-center text-orange-600 font-black text-sm border border-orange-100 shadow-inner">
            {user?.name?.charAt(0) || 'U'}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;

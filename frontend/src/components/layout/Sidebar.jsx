import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { getNavigationByRole } from '../../config/navigation';
import { LogOut } from 'lucide-react';

const Sidebar = ({ isOpen, setIsOpen }) => {
  const { user, isAdmin, logout } = useAuth();
  const location = useLocation();

  const links = getNavigationByRole(user?.role);

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div 
          className="lg:hidden fixed inset-0 bg-stone-800/40 backdrop-blur-[2px] z-20"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar sidebar-transition */}
      <aside className={`
        fixed inset-y-0 left-0 z-30 w-64 bg-white border-r border-stone-200/60 text-stone-700 flex flex-col
        transform transition-transform duration-250 ease-in-out lg:translate-x-0 lg:static
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="flex-shrink-0 flex items-center px-6 h-16 bg-white border-b border-stone-200/60">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded bg-primary flex items-center justify-center font-bold text-white text-lg">
              E
            </div>
            <span className="text-xl font-bold text-slate-800 tracking-tight">EMS</span>
          </div>
        </div>

        <div className="px-6 py-5 border-b border-stone-200/60 bg-stone-50/50">
          <p className="text-stone-800 font-bold tracking-tight truncate">{user?.name}</p>
          <p className="text-[10px] text-orange-600 font-black uppercase tracking-[0.2em] mt-1">{user?.role}</p>
        </div>

        <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
          {links.map((link) => {
            const Icon = link.icon;
            const isActive = location.pathname === link.path || 
              (link.path !== '/' && location.pathname.startsWith(link.path));
            
            return (
              <Link
                key={link.name}
                to={link.path}
                onClick={() => setIsOpen(false)}
                className={`flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-bold transition-all duration-200 ${
                  isActive 
                    ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/20 active:scale-95' 
                    : 'text-stone-500 hover:bg-stone-100 hover:text-stone-900'
                }`}
              >
                <Icon size={18} className={isActive ? 'text-white' : 'text-stone-400 group-hover:text-stone-600'} />
                {link.name}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200">
          <button 
            onClick={logout}
            className="flex items-center gap-3 px-3 py-2.5 w-full rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-red-600 transition-colors"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;

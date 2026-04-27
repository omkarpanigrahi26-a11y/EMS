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
          className="lg:hidden fixed inset-0 bg-slate-800/50 z-20"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar sidebar-transition */}
      <aside className={`
        fixed inset-y-0 left-0 z-30 w-64 bg-white border-r border-slate-200 text-slate-700 flex flex-col
        transform transition-transform duration-250 ease-in-out lg:translate-x-0 lg:static
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="flex-shrink-0 flex items-center px-6 h-16 bg-white border-b border-slate-200">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded bg-primary flex items-center justify-center font-bold text-white text-lg">
              E
            </div>
            <span className="text-xl font-bold text-slate-800 tracking-tight">EMS</span>
          </div>
        </div>

        <div className="px-6 py-4 border-b border-slate-200">
          <p className="text-slate-800 font-medium truncate">{user?.name}</p>
          <p className="text-xs text-slate-500 uppercase tracking-wider mt-0.5">{user?.role}</p>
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
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive 
                    ? 'bg-primary text-white shadow-sm' 
                    : 'hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon size={18} className={isActive ? 'text-white' : 'text-slate-500'} />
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

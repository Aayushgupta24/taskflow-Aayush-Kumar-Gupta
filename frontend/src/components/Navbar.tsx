import { useAuth } from '../context/AuthContext';
import { LogOut, User as UserIcon, Bell, Search } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="sticky top-0 z-40 w-full border-b border-slate-800/50 bg-slate-950/70 backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-8">
            <Link to="/projects" className="flex items-center gap-2 transition-transform active:scale-95">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 shadow-lg shadow-blue-500/20">
                <span className="text-lg font-black text-white">T</span>
              </div>
              <span className="text-xl font-bold tracking-tight text-white hidden sm:block">TaskFlow</span>
            </Link>

            <div className="hidden md:flex items-center relative">
              <Search className="absolute left-3 h-4 w-4 text-slate-500" />
              <input 
                type="text" 
                placeholder="Search tasks..." 
                className="h-9 w-64 rounded-xl border border-slate-800 bg-slate-900/50 pl-10 pr-4 text-sm text-slate-300 placeholder-slate-500 focus:border-blue-500/50 focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition-all"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button className="relative rounded-xl border border-slate-800 bg-slate-900/50 p-2.5 text-slate-400 hover:text-white hover:bg-slate-800 transition-all">
              <Bell className="h-5 w-5" />
              <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-blue-500 ring-4 ring-slate-950"></span>
            </button>
            
            <div className="h-8 w-[1px] bg-slate-800 mx-1 hidden sm:block"></div>

            <div className="flex items-center gap-3 pl-1">
              <div className="hidden sm:flex flex-col items-end">
                <span className="text-sm font-bold text-slate-100 leading-none">{user?.name}</span>
                <span className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mt-1">Free Plan</span>
              </div>
              
              <div className="relative group">
                <button className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-slate-300 transition-all group-hover:border-blue-500/50 group-hover:bg-slate-700 overflow-hidden">
                  <UserIcon className="h-5 w-5" />
                </button>
                
                <div className="absolute right-0 pt-2 w-48 origin-top-right scale-95 opacity-0 pointer-events-none group-hover:scale-100 group-hover:opacity-100 group-hover:pointer-events-auto transition-all duration-200">
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-2 shadow-2xl backdrop-blur-xl">
                    <button 
                      onClick={handleLogout}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-rose-400 hover:bg-rose-400/10 transition-all cursor-pointer"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign Out
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;

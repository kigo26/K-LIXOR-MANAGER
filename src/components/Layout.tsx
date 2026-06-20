import { Link, Outlet, useLocation } from 'react-router-dom';
import { LayoutDashboard, Wine, Camera, FileText, Bell, Search, Receipt, Clock, ShieldAlert, FileBarChart, Truck, Settings as SettingsIcon } from 'lucide-react';
import { useAuth } from '../lib/AuthContext';

export function Layout() {
  const { user, signOut } = useAuth();
  const location = useLocation();

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Inventory', path: '/inventory', icon: Wine },
    { name: 'Stock Take', path: '/scanner/stock', icon: Camera },
    { name: 'Deliveries', path: '/scanner/delivery', icon: FileText },
    { name: 'Expenses', path: '/expenses', icon: Receipt },
    { name: 'Shifts', path: '/shifts', icon: Clock },
    { name: 'Loss Control', path: '/loss-control', icon: ShieldAlert },
    { name: 'Reports', path: '/reports', icon: FileBarChart },
    { name: 'Suppliers', path: '/suppliers', icon: Truck },
    { name: 'Settings', path: '/settings', icon: SettingsIcon },
  ];

  return (
    <div className="flex flex-col h-screen bg-[#081C24] text-[#E0E7E9] font-sans overflow-hidden select-none">
      {/* Top Header */}
      <header className="h-20 border-b border-white/10 flex items-center justify-between px-4 md:px-8 bg-[#081C24]/90 backdrop-blur-md z-10 shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center">
            <svg className="h-12 w-12 flex-shrink-0" viewBox="0 0 100 120" fill="none">
               {/* Main Golden A */}
               <path d="M50 5 L10 110 L35 110 L45 85 L65 85 L75 110 L100 110 Z" fill="#FFB84C" />
               {/* Bottle Cutout */}
               <path d="M 45 85 L 45 45 L 48 35 L 48 20 L 52 20 L 52 35 L 55 45 L 55 85 Z" fill="#081C24" />
            </svg>
          </div>
          <div className="flex flex-col justify-center translate-y-1">
            <span className="text-3xl font-bold tracking-[0.2em] text-[#FFB84C] font-display leading-none uppercase">AGAI</span>
            <div className="flex items-center gap-1.5 mt-2">
              <span className="h-[1px] w-4 bg-[#FFB84C]/50"></span>
              <span className="text-[10px] font-sans font-bold uppercase tracking-[0.3em] text-[#00D4A5] leading-none">TRUE PUB</span>
              <span className="h-[1px] w-4 bg-[#FFB84C]/50"></span>
            </div>
          </div>
        </div>
        <div className="hidden md:flex items-center gap-6">
          <div className="relative">
            <input type="text" placeholder="Quick search products..." className="bg-white/5 border border-white/10 rounded-full py-2 px-10 text-sm w-64 focus:outline-none focus:border-[#00D4A5]/50" />
            <Search className="w-4 h-4 absolute left-4 top-2.5 opacity-40 text-white" />
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-xs font-semibold text-white truncate max-w-[100px]">{user?.name}</p>
              <p className="text-[10px] text-[#00D4A5] capitalize">{user?.role}</p>
            </div>
            <button className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#00D4A5] to-[#FFB84C] p-[2px] cursor-pointer" onClick={() => signOut?.()}>
              <div className="w-full h-full rounded-full bg-[#081C24] flex items-center justify-center font-bold text-xs uppercase hover:bg-black/20 transition-colors">
                {user?.name?.substring(0, 2) || 'JD'}
              </div>
            </button>
          </div>
        </div>
        {/* Mobile Header elements */}
        <div className="md:hidden flex items-center gap-4">
          <button className="relative p-2 text-white/60 hover:text-white transition-colors">
            <Bell size={20} />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#FF5B5B] rounded-full border border-[#081C24]"></span>
          </button>
          <button onClick={() => signOut?.()} className="text-xs uppercase tracking-widest text-[#FF5B5B] font-bold">Logout</button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar Navigation - Desktop */}
        <nav className="hidden md:flex w-60 border-r border-white/10 bg-[#081C24]/50 p-6 flex-col gap-2 shrink-0">
          <div className="mb-6 px-1">
            <p className="text-[10px] uppercase tracking-widest text-white/40 font-bold mb-4">Main Menu</p>
            <ul className="space-y-1">
              {navItems.map((item) => {
                const isActive = location.pathname === item.path;
                const Icon = item.icon;
                return (
                  <li key={item.name}>
                    <Link
                      to={item.path}
                      className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-colors ${
                        isActive 
                          ? 'bg-[#00D4A5]/10 text-[#00D4A5]' 
                          : 'text-white/60 hover:text-white'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                      {item.name}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="mt-auto px-4 py-6 bg-white/5 rounded-2xl">
            <p className="text-[10px] text-white/40 uppercase tracking-widest font-bold mb-2">Stock Alert</p>
            <p className="text-xs leading-relaxed text-white">4 items below minimum target levels.</p>
            <button className="mt-4 w-full py-2 bg-[#FFB84C] text-[#081C24] font-bold text-[10px] rounded-lg uppercase tracking-wider hover:opacity-90 transition-opacity">Review Now</button>
          </div>
        </nav>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8 relative">
          <Outlet />
        </main>
      </div>

      {/* Footer Actions */}
      <footer className="hidden md:flex h-12 border-t border-white/10 px-8 items-center justify-between text-[10px] text-white/40 font-semibold tracking-wider shrink-0 bg-[#081C24]">
        <div className="flex gap-6 uppercase">
          <span className="flex items-center gap-2"><span className="w-1.5 h-1.5 bg-[#00D4A5] rounded-full"></span> System Live</span>
          <span>v2.1.0-PRO</span>
        </div>
        <div className="uppercase flex gap-4">
          <span>Stock Leakage Analysis: <span className="text-[#FF5B5B]">-1.2%</span></span>
          <span>Shift Progress: <span className="text-[#00D4A5]">85% Complete</span></span>
        </div>
      </footer>

      {/* Mobile Navigation */}
      <nav className="md:hidden border-t border-white/10 bg-[#081C24]/90 backdrop-blur-md pb-safe shrink-0">
        <div className="flex justify-around p-2">
           {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              const Icon = item.icon;
              return (
                <Link
                  key={item.name}
                  to={item.path}
                  className={`flex flex-col items-center p-2 rounded-lg ${
                    isActive ? 'text-[#00D4A5]' : 'text-white/40'
                  }`}
                >
                  <Icon size={20} className="mb-1" />
                  <span className="text-[10px] uppercase font-medium">{item.name.split(' ')[0]}</span>
                </Link>
              );
           })}
        </div>
      </nav>
    </div>
  );
}

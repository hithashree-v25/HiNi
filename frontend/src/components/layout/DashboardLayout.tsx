import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  Calendar,
  Compass,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PlusCircle,
  Store,
  Users,
  FileText,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { NotificationBell } from '../ui/NotificationBell';

interface NavItem {
  label: string;
  to: string;
  icon: React.ReactNode;
}

export const DashboardLayout: React.FC<{
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, subtitle, actions, children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems: NavItem[] = (() => {
    if (user?.role === 'professional_planner') {
      return [
        { label: 'Studio Overview', to: '/planner', icon: <LayoutDashboard className="h-4 w-4" /> },
        { label: 'Clients & Briefs', to: '/planner/clients', icon: <Briefcase className="h-4 w-4" /> },
        { label: 'Proposals & Approvals', to: '/planner/proposals', icon: <FileText className="h-4 w-4" /> },
        { label: 'Create Event', to: '/events/create', icon: <PlusCircle className="h-4 w-4" /> },
        { label: 'Vendor Directory', to: '/vendors', icon: <Compass className="h-4 w-4" /> },
      ];
    }
    if (user?.role === 'vendor') {
      return [
        { label: 'Vendor Workspace', to: '/vendor', icon: <Store className="h-4 w-4" /> },
        { label: 'Bookings & Quotes', to: '/vendor/bookings', icon: <Calendar className="h-4 w-4" /> },
        { label: 'Packages & Pricing', to: '/vendor/packages', icon: <Package className="h-4 w-4" /> },
        { label: 'Availability Calendar', to: '/vendor/availability', icon: <Users className="h-4 w-4" /> },
      ];
    }
    return [
      { label: 'My Events', to: '/dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
      { label: 'Create Event', to: '/events/create', icon: <PlusCircle className="h-4 w-4" /> },
      { label: 'Discover Vendors', to: '/vendors', icon: <Compass className="h-4 w-4" /> },
    ];
  })();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="flex min-h-screen bg-surface-50 text-navy-950">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-navy-950/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Deep Navy Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-navy-950 text-ivory-100 transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-navy-800 px-5 py-5">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gold-500 font-serif text-lg font-bold text-navy-950">
              N
            </span>
            <div>
              <p className="font-serif text-xl font-bold text-ivory-50">NiHi</p>
              <p className="text-[10px] uppercase tracking-[0.18em] text-gold-300">
                {user?.role.replace('_', ' ')}
              </p>
            </div>
          </Link>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden">
            <X className="h-5 w-5 text-ivory-200" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-5">
          {navItems.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/dashboard' || item.to === '/planner' || item.to === '/vendor'}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-navy-800 text-gold-300 ring-1 ring-gold-500/30'
                    : 'text-ivory-200/80 hover:bg-navy-900 hover:text-ivory-50'
                }`
              }
            >
              {item.icon}
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-navy-800 p-4">
          <div className="mb-3 rounded-lg bg-navy-900/90 px-3 py-2.5">
            <p className="truncate text-xs font-semibold text-ivory-50">{user?.name}</p>
            <p className="truncate text-[11px] text-ivory-200/60">{user?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-navy-700 px-3 py-2 text-xs font-medium text-ivory-200 transition hover:bg-navy-800"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-surface-200 bg-white/95 px-4 py-3.5 backdrop-blur-sm sm:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-surface-200 p-2 text-navy-900 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              {title && <h1 className="truncate font-serif text-2xl font-bold text-navy-950">{title}</h1>}
              {subtitle && <p className="truncate text-xs text-slate-500">{subtitle}</p>}
            </div>
          </div>
          <div className="flex items-center gap-3">
            {actions}
            <NotificationBell />
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-8">{children}</main>
      </div>
    </div>
  );
};

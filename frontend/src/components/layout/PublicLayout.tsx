import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth, getDefaultDashboardPath } from '../../context/AuthContext';

export const PublicLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    if (location.hash) {
      const targetId = location.hash.replace('#', '');
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, [location.pathname, location.hash]);

  return (
    <div className="min-h-screen flex flex-col bg-ivory-50 text-navy-950">
      <header className="sticky top-0 z-30 border-b border-ivory-200 bg-ivory-50/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-950 font-serif text-xl font-bold text-gold-400">
              N
            </span>
            <div>
              <span className="font-serif text-2xl font-bold tracking-tight text-navy-950">NiHi</span>
              <span className="ml-2 hidden text-[11px] uppercase tracking-[0.2em] text-gold-600 sm:inline">
                Event Architecture
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-navy-800 md:flex">
            <NavLink to="/#features" className="hover:text-gold-600">
              Capabilities
            </NavLink>
            <NavLink to="/#how-it-works" className="hover:text-gold-600">
              How It Works
            </NavLink>
            <NavLink
              to="/vendors"
              className={({ isActive }) => (isActive ? 'text-gold-600 font-semibold' : 'hover:text-gold-600')}
            >
              Vendor Directory
            </NavLink>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            {user ? (
              <Link to={getDefaultDashboardPath(user.role)} className="btn-primary">
                Open Workspace
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg px-4 py-2 text-sm font-medium text-navy-900 hover:bg-ivory-200/70"
                >
                  Sign In
                </Link>
                <Link to="/register" className="btn-primary">
                  Get Started
                </Link>
              </>
            )}
          </div>

          <button
            onClick={() => setMenuOpen(v => !v)}
            className="rounded-lg p-2 text-navy-900 md:hidden"
            aria-label="Toggle menu"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {menuOpen && (
          <div className="border-t border-ivory-200 bg-ivory-50 px-4 py-4 md:hidden">
            <div className="flex flex-col gap-3 text-sm font-medium">
              <Link to="/vendors" onClick={() => setMenuOpen(false)}>
                Vendor Directory
              </Link>
              {user ? (
                <Link to={getDefaultDashboardPath(user.role)} className="btn-primary" onClick={() => setMenuOpen(false)}>
                  Open Workspace
                </Link>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMenuOpen(false)}>
                    Sign In
                  </Link>
                  <Link to="/register" className="btn-primary" onClick={() => setMenuOpen(false)}>
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-ivory-200 bg-ivory-100/70 py-10">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-4 text-xs text-slate-600 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <span className="font-serif text-lg font-bold text-navy-950">NiHi</span>
            <span className="ml-2">One Event. One Connected System.</span>
          </div>
          <div className="flex gap-6">
            <Link to="/vendors" className="hover:text-navy-950">Vendors</Link>
            <Link to="/login" className="hover:text-navy-950">Sign In</Link>
            <Link to="/register" className="hover:text-navy-950">Create Account</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

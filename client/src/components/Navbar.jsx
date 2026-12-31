import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { HiMenu, HiX, HiLogout, HiUser } from 'react-icons/hi';

const Navbar = ({ onMenuToggle }) => {
  const { user, logout } = useAuth();

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 glass-strong">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-4">
            {user && (
              <button
                onClick={onMenuToggle}
                className="md:hidden text-surface-300 hover:text-white transition-colors"
                id="menu-toggle"
              >
                <HiMenu className="w-6 h-6" />
              </button>
            )}
            <Link to="/" className="flex items-center gap-2 group">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center font-bold text-white text-lg group-hover:scale-110 transition-transform">
                N
              </div>
              <span className="text-xl font-bold gradient-text">HiNi</span>
            </Link>
          </div>

          <div className="flex items-center gap-4">
            {user ? (
              <>
                <div className="hidden sm:flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center">
                    <HiUser className="w-4 h-4 text-white" />
                  </div>
                  <span className="text-sm text-surface-300">{user.name}</span>
                </div>
                <button
                  onClick={logout}
                  className="flex items-center gap-2 text-surface-400 hover:text-red-400 transition-colors text-sm"
                  id="logout-btn"
                >
                  <HiLogout className="w-5 h-5" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </>
            ) : (
              <div className="flex items-center gap-3">
                <Link to="/login" className="text-surface-300 hover:text-white transition-colors text-sm font-medium">
                  Login
                </Link>
                <Link to="/register" className="btn-primary text-sm !py-2 !px-4">
                  Get Started
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;

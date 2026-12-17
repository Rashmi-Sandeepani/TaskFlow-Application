import { Link, NavLink, useNavigate } from 'react-router-dom';
import { CheckSquare, LayoutDashboard, FolderKanban, User, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to={isAuthenticated ? '/dashboard' : '/'} className="brand">
          <CheckSquare size={22} className="brand-icon" />
          <span>TaskFlow</span>
        </Link>

        {isAuthenticated ? (
          <nav className="nav-links">
            <NavLink to="/dashboard" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <LayoutDashboard size={16} />
              <span>Dashboard</span>
            </NavLink>
            <NavLink to="/tasks" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <FolderKanban size={16} />
              <span>Projects & Tasks</span>
            </NavLink>
            <NavLink to="/profile" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <User size={16} />
              <span>{user?.name || 'Profile'}</span>
            </NavLink>
            <button type="button" onClick={handleLogout} className="btn btn-ghost btn-sm">
              <LogOut size={16} />
              <span>Logout</span>
            </button>
          </nav>
        ) : (
          <nav className="nav-links">
            <Link to="/login" className="btn btn-ghost">
              Login
            </Link>
            <Link to="/signup" className="btn btn-primary">
              Sign Up
            </Link>
          </nav>
        )}
      </div>
    </header>
  );
}

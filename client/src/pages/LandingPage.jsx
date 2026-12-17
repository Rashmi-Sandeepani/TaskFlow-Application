import { Link } from 'react-router-dom';
import { LayoutDashboard, Kanban, ShieldCheck, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LandingPage() {
  const { isAuthenticated } = useAuth();

  return (
    <main className="container page">
      <section className="hero">
        <span className="hero-badge">Personal Task & Project Manager</span>
        <h1>Stay organized, hit every deadline, and finish what matters.</h1>
        <p>
          TaskFlow brings your daily tasks, personal projects, deadlines, and drag-and-drop Kanban
          boards into one clean workspace.
        </p>

        <div className="hero-actions">
          {isAuthenticated ? (
            <Link to="/dashboard" className="btn btn-primary btn-lg">
              <span>Go to Dashboard</span>
              <ArrowRight size={18} />
            </Link>
          ) : (
            <>
              <Link to="/signup" className="btn btn-primary btn-lg">
                <span>Sign Up Free</span>
                <ArrowRight size={18} />
              </Link>
              <Link to="/login" className="btn btn-secondary btn-lg">
                Login
              </Link>
            </>
          )}
        </div>

        <div className="features-grid">
          <div className="card" style={{ textAlign: 'left' }}>
            <div className="feature-icon">
              <LayoutDashboard size={20} />
            </div>
            <h3>Smart Dashboard</h3>
            <p className="page-subtitle">
              Track total tasks, completed work, overdue items, and tasks due today at a glance.
            </p>
          </div>

          <div className="card" style={{ textAlign: 'left' }}>
            <div className="feature-icon">
              <Kanban size={20} />
            </div>
            <h3>List & Kanban Views</h3>
            <p className="page-subtitle">
              Filter by status or priority, search instantly, or drag cards across To Do, In
              Progress, and Done.
            </p>
          </div>

          <div className="card" style={{ textAlign: 'left' }}>
            <div className="feature-icon">
              <ShieldCheck size={20} />
            </div>
            <h3>Private & Secure</h3>
            <p className="page-subtitle">
              Your projects and tasks are protected with encrypted passwords and token-based
              authentication.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}

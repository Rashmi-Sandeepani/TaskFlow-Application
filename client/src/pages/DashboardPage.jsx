import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ListTodo,
  CheckCircle2,
  AlertTriangle,
  CalendarClock,
  ArrowRight,
  Calendar,
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import {
  formatDueDate,
  getPriorityBadgeClass,
  getStatusBadgeClass,
  getTodayDateString,
  isTaskOverdue,
} from '../utils/taskHelpers';

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ total: 0, completed: 0, overdue: 0, dueToday: 0 });
  const [recentTasks, setRecentTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const { data } = await api.get('/tasks/summary', {
          params: { today: getTodayDateString() },
        });
        setStats(data.stats);
        setRecentTasks(data.recentTasks);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load dashboard data.');
      } finally {
        setLoading(false);
      }
    };

    fetchSummary();
  }, []);

  const summaryCards = [
    {
      label: 'Total Tasks',
      value: stats.total,
      icon: ListTodo,
      bg: '#eef2ff',
      color: '#4f46e5',
    },
    {
      label: 'Completed',
      value: stats.completed,
      icon: CheckCircle2,
      bg: '#ecfdf5',
      color: '#059669',
    },
    {
      label: 'Overdue',
      value: stats.overdue,
      icon: AlertTriangle,
      bg: '#fef2f2',
      color: '#dc2626',
    },
    {
      label: 'Due Today',
      value: stats.dueToday,
      icon: CalendarClock,
      bg: '#fffbeb',
      color: '#d97706',
    },
  ];

  return (
    <main className="container page">
      <div className="page-header">
        <div>
          <h1>Welcome back, {user?.name}</h1>
          <p className="page-subtitle">Here is a snapshot of your tasks and deadlines.</p>
        </div>
        <Link to="/tasks" className="btn btn-primary">
          <span>Manage Tasks</span>
          <ArrowRight size={16} />
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <section className="stats-grid">
        {summaryCards.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="card stat-card">
              <div>
                <div className="stat-label">{item.label}</div>
                <div className="stat-value">{loading ? '—' : item.value}</div>
              </div>
              <div className="stat-icon" style={{ background: item.bg, color: item.color }}>
                <Icon size={22} />
              </div>
            </div>
          );
        })}
      </section>

      <section className="card">
        <div className="page-header" style={{ marginBottom: 16 }}>
          <div>
            <h2>Recent Tasks</h2>
            <p className="page-subtitle">Your 5 most recently added tasks</p>
          </div>
          <Link to="/tasks" className="btn btn-secondary btn-sm">
            View All
          </Link>
        </div>

        {loading ? (
          <p className="page-subtitle">Loading recent tasks...</p>
        ) : recentTasks.length === 0 ? (
          <div style={{ padding: '20px 0' }}>
            <p className="page-subtitle" style={{ marginBottom: 12 }}>
              You haven&apos;t created any tasks yet.
            </p>
            <Link to="/tasks" className="btn btn-primary btn-sm">
              Create Your First Task
            </Link>
          </div>
        ) : (
          <div className="task-list">
            {recentTasks.map((task) => {
              const overdue = isTaskOverdue(task);
              return (
                <div
                  key={task._id}
                  className="task-row"
                  style={{
                    padding: '12px 0',
                    borderBottom: '1px solid var(--border)',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600 }}>{task.title}</div>
                    <div className="task-meta">
                      <span className={getStatusBadgeClass(task.status)}>{task.status}</span>
                      <span className={getPriorityBadgeClass(task.priority)}>{task.priority}</span>
                      {task.project && (
                        <span className="badge" style={{ background: '#f1f5f9', color: '#0f172a' }}>
                          <span
                            className="project-dot"
                            style={{ background: task.project.color || '#4f46e5' }}
                          />
                          {task.project.name}
                        </span>
                      )}
                      {task.dueDate && (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            color: overdue ? 'var(--danger)' : 'var(--text-muted)',
                            fontWeight: overdue ? 600 : 400,
                          }}
                        >
                          <Calendar size={13} />
                          {formatDueDate(task.dueDate)}
                          {overdue ? ' (Overdue)' : ''}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}

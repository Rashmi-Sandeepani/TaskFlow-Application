import { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Search,
  List,
  Kanban,
  Pencil,
  Trash2,
  Calendar,
  FolderPlus,
  FolderKanban,
  X,
} from 'lucide-react';
import api from '../api/axios';
import {
  formatDueDate,
  getPriorityBadgeClass,
  getStatusBadgeClass,
  isTaskOverdue,
} from '../utils/taskHelpers';

const STATUSES = ['To Do', 'In Progress', 'Done'];
const PROJECT_COLORS = ['#4f46e5', '#059669', '#d97706', '#dc2626', '#0284c7', '#7c3aed'];

const EMPTY_TASK_FORM = {
  title: '',
  description: '',
  status: 'To Do',
  priority: 'Medium',
  dueDate: '',
  project: '',
};

export default function TasksPage() {
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters & view state
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [projectFilter, setProjectFilter] = useState('');
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'kanban'

  // Drag-and-drop state
  const [draggedTaskId, setDraggedTaskId] = useState(null);
  const [dragOverCol, setDragOverCol] = useState('');

  // Task modal state
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [taskForm, setTaskForm] = useState(EMPTY_TASK_FORM);
  const [taskFormError, setTaskFormError] = useState('');
  const [savingTask, setSavingTask] = useState(false);

  // Project modal & panel state
  const [projectsPanelOpen, setProjectsPanelOpen] = useState(false);
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProjectId, setEditingProjectId] = useState(null);
  const [projectForm, setProjectForm] = useState({ name: '', description: '', color: '#4f46e5' });
  const [projectFormError, setProjectFormError] = useState('');
  const [savingProject, setSavingProject] = useState(false);

  const fetchProjects = useCallback(async () => {
    try {
      const { data } = await api.get('/projects');
      setProjects(data);
    } catch {
      // Errors are surfaced via task fetch if connection fails
    }
  }, []);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (statusFilter) params.status = statusFilter;
      if (priorityFilter) params.priority = priorityFilter;
      if (projectFilter) params.project = projectFilter;

      const { data } = await api.get('/tasks', { params });
      setTasks(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load tasks.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, priorityFilter, projectFilter]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchTasks();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchTasks]);

  const openCreateTask = (defaultStatus = 'To Do') => {
    setEditingTaskId(null);
    setTaskForm({
      ...EMPTY_TASK_FORM,
      status: defaultStatus,
      project: projectFilter && projectFilter !== 'none' ? projectFilter : '',
    });
    setTaskFormError('');
    setTaskModalOpen(true);
  };

  const openEditTask = (task) => {
    setEditingTaskId(task._id);
    setTaskForm({
      title: task.title,
      description: task.description || '',
      status: task.status,
      priority: task.priority,
      dueDate: task.dueDate ? task.dueDate.slice(0, 10) : '',
      project: task.project?._id || '',
    });
    setTaskFormError('');
    setTaskModalOpen(true);
  };

  const handleSaveTask = async (e) => {
    e.preventDefault();
    if (!taskForm.title.trim()) {
      setTaskFormError('Task title is required.');
      return;
    }

    setSavingTask(true);
    setTaskFormError('');
    try {
      const payload = {
        ...taskForm,
        project: taskForm.project || null,
        dueDate: taskForm.dueDate || null,
      };

      if (editingTaskId) {
        await api.put(`/tasks/${editingTaskId}`, payload);
      } else {
        await api.post('/tasks', payload);
      }

      setTaskModalOpen(false);
      await fetchTasks();
    } catch (err) {
      setTaskFormError(err.response?.data?.message || 'Failed to save task.');
    } finally {
      setSavingTask(false);
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await api.delete(`/tasks/${taskId}`);
      setTasks((prev) => prev.filter((t) => t._id !== taskId));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete task.');
    }
  };

  const handleStatusChange = async (taskId, newStatus) => {
    const previousTasks = tasks;
    setTasks((prev) =>
      prev.map((t) => (t._id === taskId ? { ...t, status: newStatus } : t))
    );

    try {
      const { data } = await api.put(`/tasks/${taskId}`, { status: newStatus });
      setTasks((prev) => prev.map((t) => (t._id === taskId ? data : t)));
    } catch (err) {
      setTasks(previousTasks);
      setError(err.response?.data?.message || 'Could not update task status.');
    }
  };

  // Drag-and-drop handlers
  const handleDragStart = (e, taskId) => {
    setDraggedTaskId(taskId);
    e.dataTransfer.setData('text/plain', taskId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDrop = (e, targetStatus) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/plain') || draggedTaskId;
    setDragOverCol('');
    setDraggedTaskId(null);

    if (!taskId) return;
    const task = tasks.find((t) => t._id === taskId);
    if (!task || task.status === targetStatus) return;

    handleStatusChange(taskId, targetStatus);
  };

  // Project handlers
  const openCreateProject = () => {
    setEditingProjectId(null);
    setProjectForm({ name: '', description: '', color: '#4f46e5' });
    setProjectFormError('');
    setProjectModalOpen(true);
  };

  const openEditProject = (proj) => {
    setEditingProjectId(proj._id);
    setProjectForm({
      name: proj.name,
      description: proj.description || '',
      color: proj.color || '#4f46e5',
    });
    setProjectFormError('');
    setProjectModalOpen(true);
  };

  const handleSaveProject = async (e) => {
    e.preventDefault();
    if (!projectForm.name.trim()) {
      setProjectFormError('Project name is required.');
      return;
    }

    setSavingProject(true);
    setProjectFormError('');
    try {
      if (editingProjectId) {
        await api.put(`/projects/${editingProjectId}`, projectForm);
      } else {
        await api.post('/projects', projectForm);
      }
      setProjectModalOpen(false);
      setEditingProjectId(null);
      setProjectForm({ name: '', description: '', color: '#4f46e5' });
      await Promise.all([fetchProjects(), fetchTasks()]);
    } catch (err) {
      setProjectFormError(err.response?.data?.message || 'Failed to save project.');
    } finally {
      setSavingProject(false);
    }
  };

  const handleDeleteProject = async (e, projectId) => {
    e.stopPropagation();
    if (!window.confirm('Delete this project? Tasks inside it will remain as standalone tasks.')) {
      return;
    }
    try {
      await api.delete(`/projects/${projectId}`);
      if (projectFilter === projectId) setProjectFilter('');
      await Promise.all([fetchProjects(), fetchTasks()]);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete project.');
    }
  };

  return (
    <main className="container page">
      <div className="page-header">
        <div>
          <h1>Projects & Tasks</h1>
          <p className="page-subtitle">
            Organize tasks by project, filter or search, and drag cards across your Kanban board.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`btn ${projectsPanelOpen ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setProjectsPanelOpen((prev) => !prev)}
          >
            <FolderKanban size={16} />
            <span>All Projects ({projects.length})</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={openCreateProject}
          >
            <FolderPlus size={16} />
            <span>New Project</span>
          </button>
          <button type="button" className="btn btn-primary" onClick={() => openCreateTask('To Do')}>
            <Plus size={16} />
            <span>New Task</span>
          </button>
        </div>
      </div>

      {/* Expandable All Projects Overview Panel */}
      {projectsPanelOpen && (
        <section className="card projects-panel">
          <div className="page-header" style={{ marginBottom: 4 }}>
            <div>
              <h2>All Projects</h2>
              <p className="page-subtitle">
                Click a project to filter its tasks, or edit and organize your projects.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setProjectsPanelOpen(false)}
              aria-label="Close projects panel"
            >
              <X size={18} />
            </button>
          </div>

          {projects.length === 0 ? (
            <div style={{ padding: '14px 0 4px' }}>
              <p className="page-subtitle" style={{ marginBottom: 10 }}>
                You don&apos;t have any projects yet.
              </p>
              <button type="button" className="btn btn-primary btn-sm" onClick={openCreateProject}>
                <FolderPlus size={15} />
                <span>Create First Project</span>
              </button>
            </div>
          ) : (
            <div className="projects-grid">
              {projects.map((proj) => (
                <div key={proj._id} className="project-card">
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                      <span className="project-dot" style={{ background: proj.color || '#4f46e5' }} />
                      <span>{proj.name}</span>
                    </div>
                    {proj.description && (
                      <p className="page-subtitle" style={{ fontSize: '0.84rem', marginTop: 6 }}>
                        {proj.description}
                      </p>
                    )}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        setProjectFilter(proj._id);
                        setProjectsPanelOpen(false);
                      }}
                    >
                      View Tasks
                    </button>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => openEditProject(proj)}
                        title="Edit project"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={(e) => handleDeleteProject(e, proj._id)}
                        title="Delete project"
                        style={{ color: 'var(--danger)' }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Project Filter Chips */}
      <div className="projects-bar">
        <button
          type="button"
          className={`project-chip ${projectFilter === '' ? 'active' : ''}`}
          onClick={() => {
            setProjectFilter('');
            setStatusFilter('');
            setPriorityFilter('');
            setSearch('');
          }}
        >
          All Tasks
        </button>
        {projects.map((proj) => (
          <div
            key={proj._id}
            role="button"
            tabIndex={0}
            className={`project-chip ${projectFilter === proj._id ? 'active' : ''}`}
            onClick={() => setProjectFilter(proj._id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') setProjectFilter(proj._id);
            }}
          >
            <span className="project-dot" style={{ background: proj.color || '#4f46e5' }} />
            <span>{proj.name}</span>
            <button
              type="button"
              title="Delete project"
              aria-label={`Delete ${proj.name}`}
              onClick={(e) => handleDeleteProject(e, proj._id)}
              style={{
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
                color: 'var(--text-muted)',
                display: 'inline-flex',
                padding: 2,
              }}
            >
              <X size={13} />
            </button>
          </div>
        ))}
      </div>

      {/* Search, Filters & View Toggle */}
      <div className="toolbar">
        <div className="filters-group">
          <div className="search-box">
            <Search size={16} />
            <input
              type="text"
              className="input"
              placeholder="Search tasks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="select"
            style={{ width: 'auto', minWidth: 145 }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
          >
            <option value="">All Statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            className="select"
            style={{ width: 'auto', minWidth: 145 }}
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            aria-label="Filter by priority"
          >
            <option value="">All Priorities</option>
            <option value="Low">Low Priority</option>
            <option value="Medium">Medium Priority</option>
            <option value="High">High Priority</option>
          </select>
        </div>

        <div className="view-toggle" role="group" aria-label="Task view mode">
          <button
            type="button"
            className={viewMode === 'list' ? 'active' : ''}
            onClick={() => setViewMode('list')}
          >
            <List size={16} />
            <span>List</span>
          </button>
          <button
            type="button"
            className={viewMode === 'kanban' ? 'active' : ''}
            onClick={() => setViewMode('kanban')}
          >
            <Kanban size={16} />
            <span>Kanban</span>
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="card">
          <p className="page-subtitle">Loading tasks...</p>
        </div>
      ) : viewMode === 'list' ? (
        tasks.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '40px 20px' }}>
            <p className="page-subtitle" style={{ marginBottom: 14 }}>
              No tasks match your current filters.
            </p>
            <button type="button" className="btn btn-primary" onClick={() => openCreateTask('To Do')}>
              <Plus size={16} />
              <span>Create Task</span>
            </button>
          </div>
        ) : (
          <div className="task-list">
            {tasks.map((task) => {
              const overdue = isTaskOverdue(task);
              return (
                <div key={task._id} className="card task-row">
                  <div style={{ flex: 1, minWidth: 220 }}>
                    <div
                      style={{
                        fontWeight: 600,
                        fontSize: '1.02rem',
                        textDecoration: task.status === 'Done' ? 'line-through' : 'none',
                        color: task.status === 'Done' ? 'var(--text-muted)' : 'var(--text)',
                      }}
                    >
                      {task.title}
                    </div>
                    {task.description && (
                      <p className="page-subtitle" style={{ marginTop: 4 }}>
                        {task.description}
                      </p>
                    )}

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

                  <div className="task-actions">
                    <select
                      className="select"
                      style={{ width: 'auto', padding: '6px 10px', fontSize: '0.84rem' }}
                      value={task.status}
                      onChange={(e) => handleStatusChange(task._id, e.target.value)}
                      aria-label={`Change status for ${task.title}`}
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => openEditTask(task)}
                      title="Edit task"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleDeleteTask(task._id)}
                      title="Delete task"
                      style={{ color: 'var(--danger)' }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
        /* Drag-and-Drop Kanban View */
        <div className="kanban-board">
          {STATUSES.map((colStatus) => {
            const columnTasks = tasks.filter((t) => t.status === colStatus);
            return (
              <div
                key={colStatus}
                className={`kanban-column ${dragOverCol === colStatus ? 'drag-over' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverCol(colStatus);
                }}
                onDragLeave={() => setDragOverCol('')}
                onDrop={(e) => handleDrop(e, colStatus)}
              >
                <div className="kanban-col-header">
                  <span>{colStatus}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span className="kanban-count">{columnTasks.length}</span>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ padding: 4 }}
                      onClick={() => openCreateTask(colStatus)}
                      title={`Add task to ${colStatus}`}
                    >
                      <Plus size={15} />
                    </button>
                  </div>
                </div>

                <div className="kanban-cards">
                  {columnTasks.length === 0 ? (
                    <p className="page-subtitle" style={{ fontSize: '0.84rem', padding: '8px 2px' }}>
                      Drop a task here
                    </p>
                  ) : (
                    columnTasks.map((task) => {
                      const overdue = isTaskOverdue(task);
                      return (
                        <div
                          key={task._id}
                          className="kanban-card"
                          draggable
                          onDragStart={(e) => handleDragStart(e, task._id)}
                          onDragEnd={() => {
                            setDraggedTaskId(null);
                            setDragOverCol('');
                          }}
                        >
                          <div style={{ fontWeight: 600, marginBottom: 4 }}>{task.title}</div>
                          {task.description && (
                            <p
                              className="page-subtitle"
                              style={{ fontSize: '0.84rem', marginBottom: 8 }}
                            >
                              {task.description}
                            </p>
                          )}

                          <div className="task-meta" style={{ marginTop: 6 }}>
                            <span className={getPriorityBadgeClass(task.priority)}>
                              {task.priority}
                            </span>
                            {task.project && (
                              <span
                                className="badge"
                                style={{ background: '#f1f5f9', color: '#0f172a' }}
                              >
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
                                }}
                              >
                                <Calendar size={12} />
                                {formatDueDate(task.dueDate)}
                              </span>
                            )}
                          </div>

                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'flex-end',
                              gap: 6,
                              marginTop: 10,
                            }}
                          >
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => openEditTask(task)}
                              title="Edit task"
                            >
                              <Pencil size={13} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => handleDeleteTask(task._id)}
                              title="Delete task"
                              style={{ color: 'var(--danger)' }}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Task Modal */}
      {taskModalOpen && (
        <div className="modal-backdrop" onClick={() => setTaskModalOpen(false)}>
          <div className="card modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingTaskId ? 'Edit Task' : 'New Task'}</h2>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setTaskModalOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            {taskFormError && <div className="alert alert-error">{taskFormError}</div>}

            <form onSubmit={handleSaveTask}>
              <div className="form-group">
                <label className="form-label" htmlFor="task-title">
                  Title
                </label>
                <input
                  id="task-title"
                  className="input"
                  placeholder="e.g., Finish quarterly report"
                  value={taskForm.title}
                  onChange={(e) => setTaskForm((prev) => ({ ...prev, title: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="task-desc">
                  Description
                </label>
                <textarea
                  id="task-desc"
                  className="textarea"
                  placeholder="Optional details..."
                  value={taskForm.description}
                  onChange={(e) =>
                    setTaskForm((prev) => ({ ...prev, description: e.target.value }))
                  }
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="task-status">
                    Status
                  </label>
                  <select
                    id="task-status"
                    className="select"
                    value={taskForm.status}
                    onChange={(e) => setTaskForm((prev) => ({ ...prev, status: e.target.value }))}
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="task-priority">
                    Priority
                  </label>
                  <select
                    id="task-priority"
                    className="select"
                    value={taskForm.priority}
                    onChange={(e) => setTaskForm((prev) => ({ ...prev, priority: e.target.value }))}
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="task-due">
                    Due Date
                  </label>
                  <input
                    id="task-due"
                    type="date"
                    className="input"
                    value={taskForm.dueDate}
                    onChange={(e) => setTaskForm((prev) => ({ ...prev, dueDate: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="task-project">
                    Project
                  </label>
                  <select
                    id="task-project"
                    className="select"
                    value={taskForm.project}
                    onChange={(e) => setTaskForm((prev) => ({ ...prev, project: e.target.value }))}
                  >
                    <option value="">No Project</option>
                    {projects.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setTaskModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingTask}>
                  {savingTask ? 'Saving...' : editingTaskId ? 'Save Changes' : 'Create Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create / Edit Project Modal */}
      {projectModalOpen && (
        <div className="modal-backdrop" onClick={() => setProjectModalOpen(false)}>
          <div className="card modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingProjectId ? 'Edit Project' : 'New Project'}</h2>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setProjectModalOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            {projectFormError && <div className="alert alert-error">{projectFormError}</div>}

            <form onSubmit={handleSaveProject}>
              <div className="form-group">
                <label className="form-label" htmlFor="project-name">
                  Project Name
                </label>
                <input
                  id="project-name"
                  className="input"
                  placeholder="e.g., Website Launch"
                  value={projectForm.name}
                  onChange={(e) => setProjectForm((prev) => ({ ...prev, name: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="project-desc">
                  Description
                </label>
                <textarea
                  id="project-desc"
                  className="textarea"
                  placeholder="Optional project notes..."
                  value={projectForm.description}
                  onChange={(e) =>
                    setProjectForm((prev) => ({ ...prev, description: e.target.value }))
                  }
                />
              </div>

              <div className="form-group">
                <span className="form-label">Badge Color</span>
                <div style={{ display: 'flex', gap: 10 }}>
                  {PROJECT_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setProjectForm((prev) => ({ ...prev, color: c }))}
                      aria-label={`Select color ${c}`}
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: '50%',
                        background: c,
                        border:
                          projectForm.color === c ? '3px solid #0f172a' : '2px solid transparent',
                        cursor: 'pointer',
                      }}
                    />
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setProjectModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingProject}>
                  {savingProject ? 'Saving...' : editingProjectId ? 'Save Changes' : 'Create Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}

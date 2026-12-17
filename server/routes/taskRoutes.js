const express = require('express');
const Task = require('../models/Task');
const Project = require('../models/Project');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

const getLocalDateString = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const validateOwnedProject = async (projectId, userId) => {
  if (!projectId) return null;
  const project = await Project.findOne({ _id: projectId, user: userId });
  return project ? project._id : false;
};

// GET /api/tasks/summary — dashboard metrics + 5 most recent tasks
router.get('/summary', async (req, res) => {
  const todayStr = /^\d{4}-\d{2}-\d{2}$/.test(req.query.today)
    ? req.query.today
    : getLocalDateString();

  const tasks = await Task.find({ user: req.user._id })
    .populate('project', 'name color')
    .sort({ createdAt: -1 });

  let completed = 0;
  let overdue = 0;
  let dueToday = 0;

  for (const task of tasks) {
    if (task.status === 'Done') {
      completed += 1;
      continue;
    }

    if (task.dueDate) {
      const dueStr = task.dueDate.toISOString().slice(0, 10);
      if (dueStr < todayStr) {
        overdue += 1;
      } else if (dueStr === todayStr) {
        dueToday += 1;
      }
    }
  }

  return res.json({
    stats: {
      total: tasks.length,
      completed,
      overdue,
      dueToday,
    },
    recentTasks: tasks.slice(0, 5),
  });
});

// GET /api/tasks — list tasks with optional status, priority, project, and search filters
router.get('/', async (req, res) => {
  const { status, priority, project, search } = req.query;
  const filter = { user: req.user._id };

  if (status && ['To Do', 'In Progress', 'Done'].includes(status)) {
    filter.status = status;
  }

  if (priority && ['Low', 'Medium', 'High'].includes(priority)) {
    filter.priority = priority;
  }

  if (project === 'none') {
    filter.project = null;
  } else if (project) {
    filter.project = project;
  }

  if (search && search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ title: regex }, { description: regex }];
  }

  const tasks = await Task.find(filter)
    .populate('project', 'name color')
    .sort({ createdAt: -1 });

  return res.json(tasks);
});

// POST /api/tasks — create a task
router.post('/', async (req, res) => {
  const { title, description, status, priority, dueDate, project } = req.body;

  if (!title || !title.trim()) {
    return res.status(400).json({ message: 'Task title is required' });
  }

  const resolvedProject = await validateOwnedProject(project, req.user._id);
  if (resolvedProject === false) {
    return res.status(400).json({ message: 'Selected project was not found' });
  }

  const task = await Task.create({
    user: req.user._id,
    project: resolvedProject,
    title: title.trim(),
    description: description ? description.trim() : '',
    status: status || 'To Do',
    priority: priority || 'Medium',
    dueDate: dueDate || null,
  });

  await task.populate('project', 'name color');
  return res.status(201).json(task);
});

// PUT /api/tasks/:id — update task fields (including Kanban status changes)
router.put('/:id', async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, user: req.user._id });

  if (!task) {
    return res.status(404).json({ message: 'Task not found' });
  }

  const { title, description, status, priority, dueDate, project } = req.body;

  if (title !== undefined) {
    if (!title.trim()) {
      return res.status(400).json({ message: 'Task title cannot be empty' });
    }
    task.title = title.trim();
  }
  if (description !== undefined) task.description = description.trim();
  if (status !== undefined) task.status = status;
  if (priority !== undefined) task.priority = priority;
  if (dueDate !== undefined) task.dueDate = dueDate || null;

  if (project !== undefined) {
    const resolvedProject = await validateOwnedProject(project, req.user._id);
    if (resolvedProject === false) {
      return res.status(400).json({ message: 'Selected project was not found' });
    }
    task.project = resolvedProject;
  }

  await task.save();
  await task.populate('project', 'name color');
  return res.json(task);
});

// DELETE /api/tasks/:id — delete a task
router.delete('/:id', async (req, res) => {
  const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.user._id });

  if (!task) {
    return res.status(404).json({ message: 'Task not found' });
  }

  return res.json({ message: 'Task deleted' });
});

module.exports = router;

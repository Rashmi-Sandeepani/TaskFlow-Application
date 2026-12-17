const express = require('express');
const Project = require('../models/Project');
const Task = require('../models/Task');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

// GET /api/projects — list user's projects
router.get('/', async (req, res) => {
  const projects = await Project.find({ user: req.user._id }).sort({ createdAt: -1 });
  return res.json(projects);
});

// POST /api/projects — create a project
router.post('/', async (req, res) => {
  const { name, description, color } = req.body;

  if (!name || !name.trim()) {
    return res.status(400).json({ message: 'Project name is required' });
  }

  const project = await Project.create({
    user: req.user._id,
    name: name.trim(),
    description: description ? description.trim() : '',
    color: color || '#4f46e5',
  });

  return res.status(201).json(project);
});

// PUT /api/projects/:id — update a user's project
router.put('/:id', async (req, res) => {
  const { name, description, color } = req.body;
  const project = await Project.findOne({ _id: req.params.id, user: req.user._id });

  if (!project) {
    return res.status(404).json({ message: 'Project not found' });
  }

  if (name !== undefined) {
    if (!name.trim()) {
      return res.status(400).json({ message: 'Project name cannot be empty' });
    }
    project.name = name.trim();
  }
  if (description !== undefined) project.description = description.trim();
  if (color !== undefined) project.color = color;

  await project.save();
  return res.json(project);
});

// DELETE /api/projects/:id — delete project and detach it from tasks
router.delete('/:id', async (req, res) => {
  const project = await Project.findOneAndDelete({ _id: req.params.id, user: req.user._id });

  if (!project) {
    return res.status(404).json({ message: 'Project not found' });
  }

  await Task.updateMany({ user: req.user._id, project: project._id }, { $set: { project: null } });
  return res.json({ message: 'Project deleted' });
});

module.exports = router;

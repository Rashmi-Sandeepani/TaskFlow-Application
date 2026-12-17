const express = require('express');
const User = require('../models/User');
const Project = require('../models/Project');
const Task = require('../models/Task');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

// GET /api/profile — get logged-in user's details
router.get('/', async (req, res) => {
  return res.json({
    id: req.user._id,
    name: req.user.name,
    email: req.user.email,
    createdAt: req.user.createdAt,
  });
});

// PUT /api/profile — update name and email
router.put('/', async (req, res) => {
  const { name, email } = req.body;

  if (!name || !name.trim() || !email || !email.trim()) {
    return res.status(400).json({ message: 'Name and email are required' });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const duplicateUser = await User.findOne({
    email: normalizedEmail,
    _id: { $ne: req.user._id },
  });

  if (duplicateUser) {
    return res.status(409).json({ message: 'Another account already uses that email' });
  }

  const user = await User.findById(req.user._id);
  user.name = name.trim();
  user.email = normalizedEmail;
  await user.save();

  return res.json({
    id: user._id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  });
});

// PUT /api/profile/password — change password after verifying current password
router.put('/password', async (req, res) => {
  const { currentPassword, newPassword, confirmNewPassword } = req.body;

  if (!currentPassword || !newPassword || !confirmNewPassword) {
    return res.status(400).json({ message: 'All password fields are required' });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({ message: 'New password must be at least 6 characters' });
  }

  if (newPassword !== confirmNewPassword) {
    return res.status(400).json({ message: 'New passwords do not match' });
  }

  const user = await User.findById(req.user._id);
  const isCurrentValid = await user.matchPassword(currentPassword);

  if (!isCurrentValid) {
    return res.status(401).json({ message: 'Current password is incorrect' });
  }

  user.password = newPassword;
  await user.save();

  return res.json({ message: 'Password updated successfully' });
});

// DELETE /api/profile — delete user account and all owned projects & tasks
router.delete('/', async (req, res) => {
  const userId = req.user._id;

  await Task.deleteMany({ user: userId });
  await Project.deleteMany({ user: userId });
  await User.findByIdAndDelete(userId);

  return res.json({ message: 'Account and all associated data deleted' });
});

module.exports = router;

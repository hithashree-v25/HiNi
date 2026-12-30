const express = require('express');
const router = express.Router();
const Task = require('../models/Task');
const auth = require('../middleware/auth.middleware');

// @route   GET /api/tasks/:eventId
router.get('/:eventId', auth, async (req, res) => {
  try {
    const tasks = await Task.find({ event: req.params.eventId }).sort({ createdAt: -1 });
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/tasks
router.post('/', auth, async (req, res) => {
  try {
    const task = new Task(req.body);
    await task.save();

    // Broadcast task creation via Socket.io
    const io = req.app.get('io');
    if (io && task.event) {
      io.to(task.event.toString()).emit('task-created', task);
    }

    res.status(201).json(task);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/tasks/:id
router.put('/:id', auth, async (req, res) => {
  try {
    const task = await Task.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!task) return res.status(404).json({ message: 'Task not found' });

    // Broadcast task update via Socket.io
    const io = req.app.get('io');
    if (io && task.event) {
      io.to(task.event.toString()).emit('task-updated', task);
    }

    res.json(task);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   DELETE /api/tasks/:id
router.delete('/:id', auth, async (req, res) => {
  try {
    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });

    // Broadcast task deletion via Socket.io
    const io = req.app.get('io');
    if (io && task.event) {
      io.to(task.event.toString()).emit('task-deleted', { _id: task._id });
    }

    res.json({ message: 'Task deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;

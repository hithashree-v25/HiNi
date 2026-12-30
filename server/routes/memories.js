const express = require('express');
const router = express.Router();
const Memory = require('../models/Memory');
const auth = require('../middleware/auth.middleware');
const multer = require('multer');
const path = require('path');

const storage = multer.diskStorage({
  destination: (req, file, cb) => { cb(null, 'uploads/'); },
  filename: (req, file, cb) => { cb(null, `${Date.now()}-${file.originalname}`); }
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|gif|mp4|mov|webm|webp/;
    const extname = allowed.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowed.test(file.mimetype);
    if (extname && mimetype) cb(null, true);
    else cb(new Error('Only images and videos are allowed'));
  }
});

// @route   GET /api/memories/:eventId
router.get('/:eventId', auth, async (req, res) => {
  try {
    const memories = await Memory.find({ event: req.params.eventId }).sort({ createdAt: -1 });
    res.json(memories);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/memories
router.post('/', auth, upload.single('file'), async (req, res) => {
  try {
    const memory = new Memory({
      fileUrl: req.file ? `/uploads/${req.file.filename}` : req.body.fileUrl,
      type: req.body.type || 'photo',
      caption: req.body.caption || '',
      event: req.body.event
    });
    await memory.save();

    // Broadcast new memory to all clients in the event room via Socket.io
    const io = req.app.get('io');
    if (io && memory.event) {
      io.to(memory.event.toString()).emit('memory-added', memory);
    }

    res.status(201).json(memory);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   DELETE /api/memories/:id
router.delete('/:id', auth, async (req, res) => {
  try {
    const memory = await Memory.findByIdAndDelete(req.params.id);
    if (!memory) return res.status(404).json({ message: 'Memory not found' });
    res.json({ message: 'Memory deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;

const express = require('express');
const router = express.Router();
const Budget = require('../models/Budget');
const auth = require('../middleware/auth.middleware');

// @route   GET /api/budget/:eventId
router.get('/:eventId', auth, async (req, res) => {
  try {
    const items = await Budget.find({ event: req.params.eventId }).sort({ category: 1 });
    res.json(items);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/budget/:eventId/summary
router.get('/:eventId/summary', auth, async (req, res) => {
  try {
    const items = await Budget.find({ event: req.params.eventId });
    const totalEstimated = items.reduce((sum, item) => sum + item.estimatedCost, 0);
    const totalActual = items.reduce((sum, item) => sum + item.actualCost, 0);
    const totalPaid = items.filter(i => i.paid).reduce((sum, item) => sum + item.actualCost, 0);
    res.json({
      totalEstimated,
      totalActual,
      totalPaid,
      remaining: totalEstimated - totalActual,
      itemCount: items.length
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/budget
router.post('/', auth, async (req, res) => {
  try {
    const item = new Budget(req.body);
    await item.save();
    res.status(201).json(item);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/budget/:id
router.put('/:id', auth, async (req, res) => {
  try {
    const item = await Budget.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!item) return res.status(404).json({ message: 'Budget item not found' });
    res.json(item);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   DELETE /api/budget/:id
router.delete('/:id', auth, async (req, res) => {
  try {
    const item = await Budget.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ message: 'Budget item not found' });
    res.json({ message: 'Budget item deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;

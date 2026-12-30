const express = require('express');
const router = express.Router();
const Guest = require('../models/Guest');
const QRCode = require('qrcode');
const auth = require('../middleware/auth.middleware');

// @route   GET /api/guests/:eventId
router.get('/:eventId', auth, async (req, res) => {
  try {
    const guests = await Guest.find({ event: req.params.eventId }).sort({ name: 1 });
    res.json(guests);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/guests
router.post('/', auth, async (req, res) => {
  try {
    const guest = new Guest(req.body);
    const qrData = JSON.stringify({ guestId: guest._id, event: guest.event });
    guest.qrCode = await QRCode.toDataURL(qrData);
    await guest.save();
    res.status(201).json(guest);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/guests/:id
router.put('/:id', auth, async (req, res) => {
  try {
    const guest = await Guest.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!guest) return res.status(404).json({ message: 'Guest not found' });
    res.json(guest);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/guests/:id/checkin
router.post('/:id/checkin', auth, async (req, res) => {
  try {
    const guest = await Guest.findByIdAndUpdate(
      req.params.id,
      { $set: { checkedIn: true, checkedInAt: new Date() } },
      { new: true }
    );
    if (!guest) return res.status(404).json({ message: 'Guest not found' });

    const io = req.app.get('io');
    if (io) {
      io.to(guest.event.toString()).emit('guest-checked-in', guest);
    }

    res.json(guest);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/guests/public/:id
router.get('/public/:id', async (req, res) => {
  try {
    const guest = await Guest.findById(req.params.id);
    if (!guest) return res.status(404).json({ message: 'Invitation not found' });

    const Event = require('../models/Event');
    const event = await Event.findById(guest.event);

    res.json({
      guest: {
        _id: guest._id,
        name: guest.name,
        rsvpStatus: guest.rsvpStatus,
        dietaryPreference: guest.dietaryPreference || '',
        phone: guest.phone || '',
        email: guest.email || ''
      },
      eventTitle: event ? event.title : 'Event'
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/guests/public/:id/rsvp
router.put('/public/:id/rsvp', async (req, res) => {
  try {
    const { rsvpStatus, dietaryPreference } = req.body;
    const guest = await Guest.findByIdAndUpdate(
      req.params.id,
      { $set: { rsvpStatus, dietaryPreference } },
      { new: true }
    );
    if (!guest) return res.status(404).json({ message: 'Guest not found' });

    const io = req.app.get('io');
    if (io) {
      io.to(guest.event.toString()).emit('guest-rsvp-updated', guest);
    }

    res.json(guest);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   DELETE /api/guests/:id
router.delete('/:id', auth, async (req, res) => {
  try {
    const guest = await Guest.findByIdAndDelete(req.params.id);
    if (!guest) return res.status(404).json({ message: 'Guest not found' });
    res.json({ message: 'Guest deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;

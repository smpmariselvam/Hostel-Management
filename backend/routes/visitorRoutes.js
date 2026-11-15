const express = require('express');
const router = express.Router();
const Visitor = require('../models/Visitor');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { protect, isAdminOrStaff } = require('../middleware/authMiddleware');

const populateVisitor = [
  { path: 'hostResident', select: 'name contactNumber assignedRoom', populate: { path: 'assignedRoom', select: 'roomNumber' } },
  { path: 'registeredBy', select: 'name role' }
];

router.post('/', protect, async (req, res) => {
  try {
    const {
      visitorName,
      visitorPhone,
      visitorIdType,
      visitorIdNumber,
      purpose,
      vehicleNumber,
      notes,
      hostResident
    } = req.body;

    const cleanName = String(visitorName || '').trim();
    const cleanPhone = String(visitorPhone || '').trim();
    const cleanPurpose = String(purpose || '').trim();
    const allowedIdTypes = ['Aadhaar', 'Driving License', 'Passport', 'Voter ID', 'Other'];

    if (cleanName.length < 2) {
      return res.status(400).json({ message: 'Visitor name must be at least 2 characters' });
    }

    if (!/^\d{10}$/.test(cleanPhone)) {
      return res.status(400).json({ message: 'Visitor phone must be a valid 10-digit number' });
    }

    if (cleanPurpose.length < 3) {
      return res.status(400).json({ message: 'Purpose must be at least 3 characters' });
    }

    if (visitorIdType && !allowedIdTypes.includes(visitorIdType)) {
      return res.status(400).json({ message: 'Invalid ID type selected' });
    }

    let hostId;
    if (req.user.role === 'resident') {
      if (!req.user.assignedRoom) {
        return res.status(400).json({ message: 'Room assignment is required before registering a visitor' });
      }
      hostId = req.user._id;
    } else if (req.user.role === 'admin' || req.user.role === 'staff') {
      if (!hostResident) {
        return res.status(400).json({ message: 'Please select the host resident' });
      }
      const host = await User.findById(hostResident);
      if (!host || host.role !== 'resident') {
        return res.status(400).json({ message: 'Selected host must be a valid resident' });
      }
      hostId = host._id;
    } else {
      return res.status(403).json({ message: 'Not authorized to register visitors' });
    }

    const visitor = await Visitor.create({
      visitorName: cleanName,
      visitorPhone: cleanPhone,
      visitorIdType: visitorIdType || 'Other',
      visitorIdNumber: String(visitorIdNumber || '').trim(),
      purpose: cleanPurpose,
      vehicleNumber: String(vehicleNumber || '').trim(),
      notes: String(notes || '').trim(),
      hostResident: hostId,
      registeredBy: req.user._id,
      checkInTime: new Date(),
      status: 'Checked In'
    });

    const populated = await Visitor.findById(visitor._id).populate(populateVisitor);

    if (String(hostId) !== String(req.user._id)) {
      await Notification.create({
        recipient: hostId,
        title: 'Visitor Checked In',
        message: `${cleanName} has been checked in to visit you.`,
        type: 'visitor'
      });
    }

    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/my', protect, async (req, res) => {
  try {
    const visitors = await Visitor.find({ hostResident: req.user._id })
      .populate(populateVisitor)
      .sort({ checkInTime: -1 })
      .lean();
    res.json(visitors);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/', protect, isAdminOrStaff, async (req, res) => {
  try {
    const filter = {};
    if (req.query.status === 'Checked In' || req.query.status === 'Checked Out') {
      filter.status = req.query.status;
    }

    const visitors = await Visitor.find(filter)
      .populate(populateVisitor)
      .sort({ checkInTime: -1 })
      .lean();
    res.json(visitors);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/:id/checkout', protect, async (req, res) => {
  try {
    const visitor = await Visitor.findById(req.params.id);
    if (!visitor) {
      return res.status(404).json({ message: 'Visitor record not found' });
    }

    const isManager = req.user.role === 'admin' || req.user.role === 'staff';
    const isHost = String(visitor.hostResident) === String(req.user._id);

    if (!isManager && !isHost) {
      return res.status(403).json({ message: 'Not authorized to check out this visitor' });
    }

    if (visitor.status === 'Checked Out') {
      return res.status(400).json({ message: 'Visitor is already checked out' });
    }

    visitor.status = 'Checked Out';
    visitor.checkOutTime = new Date();
    await visitor.save();

    const populated = await Visitor.findById(visitor._id).populate(populateVisitor);

    if (!isHost) {
      await Notification.create({
        recipient: visitor.hostResident,
        title: 'Visitor Checked Out',
        message: `${visitor.visitorName} has been checked out.`,
        type: 'visitor'
      });
    }

    res.json(populated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.delete('/:id', protect, isAdminOrStaff, async (req, res) => {
  try {
    const visitor = await Visitor.findByIdAndDelete(req.params.id);
    if (!visitor) {
      return res.status(404).json({ message: 'Visitor record not found' });
    }
    res.json({ message: 'Visitor record deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;

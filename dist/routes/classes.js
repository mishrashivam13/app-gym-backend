"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const db_1 = require("../config/db");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Apply auth token validation to all class routes
router.use(auth_1.authenticateToken);
// @route   GET /api/classes
// @desc    Get all scheduled classes
router.get('/', (req, res) => {
    try {
        const classes = db_1.db.getClasses();
        res.json(classes);
    }
    catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});
// @route   GET /api/classes/my-bookings
// @desc    Get current member's booked sessions
router.get('/my-bookings', (req, res) => {
    try {
        if (!req.user)
            return res.status(401).json({ message: 'Unauthorized' });
        const bookings = db_1.db.getBookings().filter(b => b.userId === req.user?.id);
        const classes = db_1.db.getClasses();
        // Join booking with class session info
        const myClasses = bookings.map(booking => {
            const classSession = classes.find(c => c.id === booking.classSessionId);
            return {
                bookingId: booking.id,
                bookedAt: booking.bookedAt,
                ...classSession
            };
        }).filter(c => c.id !== undefined); // filter out deleted classes
        res.json(myClasses);
    }
    catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});
// @route   POST /api/classes
// @desc    Create/Schedule a new class session (Admin/Trainer)
router.post('/', (0, auth_1.requireRole)(['admin', 'trainer']), (req, res) => {
    const { title, trainerName, date, startTime, endTime, maxCapacity } = req.body;
    if (!title || !trainerName || !date || !startTime || !endTime || !maxCapacity) {
        return res.status(400).json({ message: 'Please enter all class fields' });
    }
    try {
        const newClass = {
            id: 'c_' + Math.random().toString(36).substr(2, 9),
            title,
            trainerName,
            date,
            startTime,
            endTime,
            maxCapacity: Number(maxCapacity),
            bookedCount: 0
        };
        db_1.db.addClass(newClass);
        res.status(201).json(newClass);
    }
    catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});
// @route   POST /api/classes/:id/book
// @desc    Book a slot in a class session (Member only)
router.post('/:id/book', (0, auth_1.requireRole)(['member']), (req, res) => {
    const { id } = req.params;
    try {
        if (!req.user)
            return res.status(401).json({ message: 'Unauthorized' });
        const classes = db_1.db.getClasses();
        const classSession = classes.find(c => c.id === id);
        if (!classSession) {
            return res.status(404).json({ message: 'Class session not found' });
        }
        // Check capacity
        if (classSession.bookedCount >= classSession.maxCapacity) {
            return res.status(400).json({ message: 'Class is fully booked' });
        }
        // Check if already booked
        const bookings = db_1.db.getBookings();
        const alreadyBooked = bookings.some(b => b.classSessionId === id && b.userId === req.user?.id);
        if (alreadyBooked) {
            return res.status(400).json({ message: 'You have already booked this class' });
        }
        const newBooking = {
            id: 'b_' + Math.random().toString(36).substr(2, 9),
            classSessionId: id,
            userId: req.user.id,
            bookedAt: new Date().toISOString()
        };
        db_1.db.addBooking(newBooking);
        res.status(201).json({ message: 'Class booked successfully', booking: newBooking });
    }
    catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});
// @route   DELETE /api/classes/:id/book
// @desc    Cancel a booking (Member or Admin)
router.delete('/:id/book', (req, res) => {
    const { id } = req.params; // class id
    try {
        if (!req.user)
            return res.status(401).json({ message: 'Unauthorized' });
        const bookings = db_1.db.getBookings();
        // Find booking for this class and current user
        const booking = bookings.find(b => b.classSessionId === id && b.userId === req.user?.id);
        if (!booking) {
            return res.status(404).json({ message: 'Booking not found for this class' });
        }
        const success = db_1.db.removeBooking(booking.id);
        if (success) {
            res.json({ message: 'Booking cancelled successfully' });
        }
        else {
            res.status(400).json({ message: 'Failed to cancel booking' });
        }
    }
    catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});
exports.default = router;

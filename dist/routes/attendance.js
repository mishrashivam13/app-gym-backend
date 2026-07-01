"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const db_1 = require("../config/db");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
router.use(auth_1.authenticateToken);
// @route   POST /api/attendance/checkin
// @desc    Log attendance check-in for a member
router.post('/checkin', (req, res) => {
    const { userId } = req.body;
    if (!userId) {
        return res.status(400).json({ message: 'User ID is required for check-in' });
    }
    try {
        if (!req.user)
            return res.status(401).json({ message: 'Unauthorized' });
        // Restrict member from checking in other members
        if (req.user.role === 'member' && req.user.id !== userId) {
            return res.status(403).json({ message: 'Forbidden: Cannot check-in other members' });
        }
        const users = db_1.db.getUsers();
        const targetUser = users.find(u => u.id === userId && u.role === 'member');
        if (!targetUser) {
            return res.status(404).json({ message: 'Member not found' });
        }
        if (targetUser.membershipStatus !== 'active') {
            return res.status(400).json({
                message: `Check-in denied: Member status is '${targetUser.membershipStatus}'`
            });
        }
        // Check if user already checked in today (in local timezone)
        const todayStr = new Date().toISOString().split('T')[0];
        const attendanceLogs = db_1.db.getAttendance();
        const alreadyCheckedInToday = attendanceLogs.some(a => {
            return a.userId === userId && a.checkInTime.split('T')[0] === todayStr;
        });
        if (alreadyCheckedInToday) {
            return res.status(400).json({ message: 'Member already checked in today' });
        }
        // Determine status (simple check: if checked in after 9:00 AM, consider it 'late' for morning classes or just simple rule)
        const currentHour = new Date().getHours();
        const status = currentHour >= 11 ? 'late' : 'present'; // Let's say checkin before 11am is normal, after is late, or just present.
        const newAttendance = {
            id: 'a_' + Math.random().toString(36).substr(2, 9),
            userId,
            checkInTime: new Date().toISOString(),
            status
        };
        db_1.db.addAttendance(newAttendance);
        res.status(201).json({
            message: 'Check-in successful',
            attendance: newAttendance,
            memberName: targetUser.name
        });
    }
    catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});
// @route   GET /api/attendance/history
// @desc    Get check-in history logs
router.get('/history', (req, res) => {
    try {
        if (!req.user)
            return res.status(401).json({ message: 'Unauthorized' });
        const attendanceLogs = db_1.db.getAttendance();
        const users = db_1.db.getUsers();
        let logs = [];
        if (req.user.role === 'admin' || req.user.role === 'trainer') {
            // Admins and trainers see all attendance logs, joined with user names
            logs = attendanceLogs.map(a => {
                const member = users.find(u => u.id === a.userId);
                return {
                    ...a,
                    memberName: member ? member.name : 'Unknown User',
                    memberEmail: member ? member.email : 'Unknown Email'
                };
            });
        }
        else {
            // Members only see their own attendance logs
            logs = attendanceLogs
                .filter(a => a.userId === req.user?.id)
                .map(a => ({
                ...a,
                memberName: req.user?.email || 'Me'
            }));
        }
        // Sort by check-in time descending
        logs.sort((a, b) => new Date(b.checkInTime).getTime() - new Date(a.checkInTime).getTime());
        res.json(logs);
    }
    catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});
exports.default = router;

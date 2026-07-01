"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const db_1 = require("../config/db");
const auth_1 = require("../middleware/auth");
const whatsapp_1 = require("../utils/whatsapp");
const router = (0, express_1.Router)();
// Apply admin or trainer restriction to all member management routes
router.use(auth_1.authenticateToken);
router.use((0, auth_1.requireRole)(['admin', 'trainer']));
// @route   GET /api/admin/members
// @desc    Get all members
router.get('/', (req, res) => {
    try {
        const users = db_1.db.getUsers();
        // Return only members (role = member)
        const members = users
            .filter(u => u.role === 'member')
            .map(({ password, ...user }) => user);
        res.json(members);
    }
    catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});
// @route   POST /api/admin/members
// @desc    Add a new member manually (Admin/Trainer)
router.post('/', async (req, res) => {
    const { name, email, password, phone, trainerId, membershipPlanId, membershipExpiryDate, membershipStatus } = req.body;
    if (!name || !email) {
        return res.status(400).json({ message: 'Name and email are required' });
    }
    try {
        const users = db_1.db.getUsers();
        const existing = users.find(u => u.email.toLowerCase() === email.toLowerCase());
        if (existing) {
            return res.status(400).json({ message: 'Email already registered' });
        }
        const defaultPass = password || 'member123';
        const salt = await bcryptjs_1.default.genSalt(10);
        const hashedPassword = await bcryptjs_1.default.hash(defaultPass, salt);
        const newMember = {
            id: 'u_' + Math.random().toString(36).substr(2, 9),
            name,
            email: email.toLowerCase(),
            password: hashedPassword,
            phone: phone || undefined,
            trainerId: trainerId || undefined,
            role: 'member',
            membershipStatus: membershipStatus || 'active',
            membershipPlanId: membershipPlanId || undefined,
            membershipExpiryDate: membershipExpiryDate || undefined,
            joinedAt: new Date().toISOString()
        };
        db_1.db.addUser(newMember);
        // Send WhatsApp notification if phone number is provided
        if (phone) {
            const msg = `Hello ${name}! Welcome to *CentrumGym* 🏋️. Your account has been registered successfully.
      
Login Details:
📧 Email: ${email.toLowerCase()}
🔑 Password: ${defaultPass}
🛡️ Status: ${newMember.membershipStatus.toUpperCase()}

Download the app and start training today!`;
            // Trigger Twilio async
            (0, whatsapp_1.sendWhatsAppAlert)(phone, msg).catch(err => {
                console.error('Failed to trigger WhatsApp alert async:', err);
            });
        }
        const { password: _, ...memberWithoutPassword } = newMember;
        res.status(201).json(memberWithoutPassword);
    }
    catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});
// @route   POST /api/admin/members/:id/reset-password
// @desc    Reset a member's password and send WhatsApp notification
router.post('/:id/reset-password', async (req, res) => {
    const { id } = req.params;
    const { newPassword } = req.body;
    try {
        const users = db_1.db.getUsers();
        const member = users.find(u => u.id === id && u.role === 'member');
        if (!member) {
            return res.status(404).json({ message: 'Member profile not found' });
        }
        const generatedPassword = newPassword || 'reset' + Math.floor(1000 + Math.random() * 9000);
        const salt = await bcryptjs_1.default.genSalt(10);
        const hashedPassword = await bcryptjs_1.default.hash(generatedPassword, salt);
        // Save in DB
        db_1.db.updateUser(id, { password: hashedPassword });
        // Send WhatsApp alert if member has registered phone
        if (member.phone) {
            const msg = `Hello ${member.name}!
      
Your *CentrumGym* account password has been reset by the administrator.

📧 Email: ${member.email}
🔑 New Password: ${generatedPassword}

Please log in and update your password immediately.`;
            (0, whatsapp_1.sendWhatsAppAlert)(member.phone, msg).catch(err => {
                console.error('Failed to send reset WhatsApp notification async:', err);
            });
        }
        res.json({
            message: 'Password reset successful',
            newPassword: generatedPassword
        });
    }
    catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});
// @route   PUT /api/admin/members/:id
// @desc    Update a member's status, plan, or details
router.put('/:id', (req, res) => {
    const { id } = req.params;
    const { name, email, phone, trainerId, membershipStatus, membershipPlanId, membershipExpiryDate } = req.body;
    try {
        const users = db_1.db.getUsers();
        const member = users.find(u => u.id === id && u.role === 'member');
        if (!member) {
            return res.status(404).json({ message: 'Member not found' });
        }
        const updates = {};
        if (name !== undefined)
            updates.name = name;
        if (email !== undefined)
            updates.email = email.toLowerCase();
        if (phone !== undefined)
            updates.phone = phone;
        if (trainerId !== undefined)
            updates.trainerId = trainerId;
        if (membershipStatus !== undefined)
            updates.membershipStatus = membershipStatus;
        if (membershipPlanId !== undefined)
            updates.membershipPlanId = membershipPlanId;
        if (membershipExpiryDate !== undefined)
            updates.membershipExpiryDate = membershipExpiryDate;
        const updated = db_1.db.updateUser(id, updates);
        if (!updated) {
            return res.status(400).json({ message: 'Could not update user' });
        }
        const { password: _, ...updatedWithoutPassword } = updated;
        res.json(updatedWithoutPassword);
    }
    catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});
// @route   DELETE /api/admin/members/:id
// @desc    Delete a member
router.delete('/:id', (req, res) => {
    const { id } = req.params;
    try {
        const users = db_1.db.getUsers();
        const memberIdx = users.findIndex(u => u.id === id && u.role === 'member');
        if (memberIdx === -1) {
            return res.status(404).json({ message: 'Member not found' });
        }
        // Delete bookings
        const bookings = db_1.db.getBookings();
        const updatedBookings = bookings.filter(b => b.userId !== id);
        db_1.db.data.bookings = updatedBookings;
        // Delete attendance
        const attendance = db_1.db.getAttendance();
        const updatedAttendance = attendance.filter(a => a.userId !== id);
        db_1.db.data.attendance = updatedAttendance;
        // Delete plans
        const workoutPlans = db_1.db.getWorkoutPlans();
        const updatedWorkouts = workoutPlans.filter(w => w.userId !== id);
        db_1.db.data.workoutPlans = updatedWorkouts;
        const dietPlans = db_1.db.getDietPlans();
        const updatedDiets = dietPlans.filter(d => d.userId !== id);
        db_1.db.data.dietPlans = updatedDiets;
        // Remove user
        users.splice(memberIdx, 1);
        db_1.db.save();
        res.json({ message: 'Member deleted successfully' });
    }
    catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});
exports.default = router;

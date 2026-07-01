"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const db_1 = require("../config/db");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
router.use(auth_1.authenticateToken);
// @route   GET /api/payments
// @desc    Get current member's payments history
router.get('/', (req, res) => {
    try {
        if (!req.user)
            return res.status(401).json({ message: 'Unauthorized' });
        const logs = db_1.db.getPayments()
            .filter(p => p.userId === req.user?.id)
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        res.json(logs);
    }
    catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});
// @route   GET /api/payments/admin
// @desc    Get all gym payments logs (Admin only)
router.get('/admin', (0, auth_1.requireRole)(['admin', 'trainer']), (req, res) => {
    try {
        const payments = db_1.db.getPayments();
        const users = db_1.db.getUsers();
        const results = payments.map(p => {
            const u = users.find(user => user.id === p.userId);
            return {
                ...p,
                memberName: u ? u.name : 'Unknown Member',
                memberEmail: u ? u.email : 'N/A'
            };
        }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        res.json(results);
    }
    catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});
// @route   POST /api/payments/admin
// @desc    Record a member payment invoice (Admin only)
router.post('/admin', (0, auth_1.requireRole)(['admin', 'trainer']), (req, res) => {
    const { userId, amount, planName, status } = req.body;
    if (!userId || !amount || !planName) {
        return res.status(400).json({ message: 'Please enter all payment fields' });
    }
    try {
        const users = db_1.db.getUsers();
        const userExists = users.some(u => u.id === userId && u.role === 'member');
        if (!userExists) {
            return res.status(404).json({ message: 'Member profile not found' });
        }
        const newPayment = {
            id: 'pay_' + Math.random().toString(36).substr(2, 9),
            userId,
            amount: Number(amount),
            date: new Date().toISOString().split('T')[0],
            status: status || 'paid',
            planName
        };
        db_1.db.addPayment(newPayment);
        res.status(201).json(newPayment);
    }
    catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});
exports.default = router;

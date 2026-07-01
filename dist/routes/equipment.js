"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const db_1 = require("../config/db");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
router.use(auth_1.authenticateToken);
// @route   GET /api/admin/equipment
// @desc    Get all gym equipment inventory (All authenticated users can view)
router.get('/', (req, res) => {
    try {
        const logs = db_1.db.getEquipment();
        res.json(logs);
    }
    catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});
// Apply write restrictions to admin or trainers
router.use((0, auth_1.requireRole)(['admin', 'trainer']));
// @route   POST /api/admin/equipment
// @desc    Add a new gym equipment item
router.post('/', (req, res) => {
    const { name, status } = req.body;
    if (!name) {
        return res.status(400).json({ message: 'Equipment name is required' });
    }
    try {
        const newEq = {
            id: 'eq_' + Math.random().toString(36).substr(2, 9),
            name,
            status: status || 'working',
            lastServiceDate: new Date().toISOString().split('T')[0]
        };
        db_1.db.addEquipment(newEq);
        res.status(201).json(newEq);
    }
    catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});
// @route   PUT /api/admin/equipment/:id
// @desc    Update status of an equipment item
router.put('/:id', (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    if (!status) {
        return res.status(400).json({ message: 'Equipment status is required' });
    }
    try {
        const updated = db_1.db.updateEquipment(id, {
            status,
            lastServiceDate: new Date().toISOString().split('T')[0]
        });
        if (!updated) {
            return res.status(404).json({ message: 'Equipment item not found' });
        }
        res.json(updated);
    }
    catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});
exports.default = router;

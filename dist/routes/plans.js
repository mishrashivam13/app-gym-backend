"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const db_1 = require("../config/db");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
router.use(auth_1.authenticateToken);
// @route   GET /api/plans/membership
// @desc    Get all available membership plans
router.get('/membership', (req, res) => {
    try {
        const plans = db_1.db.getPlans();
        res.json(plans);
    }
    catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});
// ==========================================
// WORKOUT PLANS SECTION
// ==========================================
// @route   GET /api/plans/workout
router.get('/workout', (req, res) => {
    const queryUserId = req.query.userId;
    try {
        if (!req.user)
            return res.status(401).json({ message: 'Unauthorized' });
        let userId = req.user.id;
        if (req.user.role === 'admin' || req.user.role === 'trainer') {
            if (queryUserId)
                userId = queryUserId;
        }
        const plan = db_1.db.getWorkoutPlans().find(w => w.userId === userId);
        if (!plan)
            return res.status(404).json({ message: 'No workout plan assigned' });
        res.json(plan);
    }
    catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});
// @route   POST /api/plans/workout
router.post('/workout', (0, auth_1.requireRole)(['admin', 'trainer']), (req, res) => {
    const { userId, title, description, exercises } = req.body;
    if (!userId || !title || !exercises || !Array.isArray(exercises)) {
        return res.status(400).json({ message: 'User ID, title, and exercises are required' });
    }
    try {
        const newWorkoutPlan = {
            id: 'w_' + Math.random().toString(36).substr(2, 9),
            userId,
            title,
            description: description || '',
            exercises
        };
        db_1.db.setWorkoutPlan(newWorkoutPlan);
        res.status(201).json(newWorkoutPlan);
    }
    catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});
// ==========================================
// DIET PLANS SECTION
// ==========================================
// @route   GET /api/plans/diet
router.get('/diet', (req, res) => {
    const queryUserId = req.query.userId;
    try {
        if (!req.user)
            return res.status(401).json({ message: 'Unauthorized' });
        let userId = req.user.id;
        if (req.user.role === 'admin' || req.user.role === 'trainer') {
            if (queryUserId)
                userId = queryUserId;
        }
        const plan = db_1.db.getDietPlans().find(d => d.userId === userId);
        if (!plan)
            return res.status(404).json({ message: 'No diet plan assigned' });
        res.json(plan);
    }
    catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});
// @route   POST /api/plans/diet
router.post('/diet', (0, auth_1.requireRole)(['admin', 'trainer']), (req, res) => {
    const { userId, title, description, meals } = req.body;
    if (!userId || !title || !meals || !Array.isArray(meals)) {
        return res.status(400).json({ message: 'User ID, title, and meals are required' });
    }
    try {
        const newDietPlan = {
            id: 'd_' + Math.random().toString(36).substr(2, 9),
            userId,
            title,
            description: description || '',
            meals
        };
        db_1.db.setDietPlan(newDietPlan);
        res.status(201).json(newDietPlan);
    }
    catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});
// ==========================================
// BODY MEASUREMENT LOGS SECTION
// ==========================================
// @route   GET /api/plans/measurements
// @desc    Get weight/body progress measurements history
router.get('/measurements', (req, res) => {
    const queryUserId = req.query.userId;
    try {
        if (!req.user)
            return res.status(401).json({ message: 'Unauthorized' });
        let userId = req.user.id;
        if (req.user.role === 'admin' || req.user.role === 'trainer') {
            if (queryUserId)
                userId = queryUserId;
        }
        const logs = db_1.db.getMeasurements()
            .filter(m => m.userId === userId)
            .sort((a, b) => new Date(b.loggedAt).getTime() - new Date(a.loggedAt).getTime());
        res.json(logs);
    }
    catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});
// @route   POST /api/plans/measurements
// @desc    Log a new body progress measurement
router.post('/measurements', (req, res) => {
    const { userId, weight, bodyFat, muscleMass } = req.body;
    if (!weight) {
        return res.status(400).json({ message: 'Body weight is required' });
    }
    try {
        if (!req.user)
            return res.status(401).json({ message: 'Unauthorized' });
        let targetUserId = req.user.id;
        // Admins can log for other members
        if (req.user.role === 'admin' || req.user.role === 'trainer') {
            if (userId)
                targetUserId = userId;
        }
        const newMeasurement = {
            id: 'm_' + Math.random().toString(36).substr(2, 9),
            userId: targetUserId,
            weight: Number(weight),
            bodyFat: bodyFat ? Number(bodyFat) : undefined,
            muscleMass: muscleMass ? Number(muscleMass) : undefined,
            loggedAt: new Date().toISOString().split('T')[0]
        };
        db_1.db.addMeasurement(newMeasurement);
        res.status(201).json(newMeasurement);
    }
    catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});
exports.default = router;

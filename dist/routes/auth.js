"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const db_1 = require("../config/db");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-gym-key-123';
// @route   POST /api/auth/register
// @desc    Register a new member
router.post('/register', async (req, res) => {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
        return res.status(400).json({ message: 'Please enter all fields' });
    }
    try {
        const users = db_1.db.getUsers();
        const existingUser = users.find(u => u.email.toLowerCase() === email.toLowerCase());
        if (existingUser) {
            return res.status(400).json({ message: 'User already exists' });
        }
        const salt = await bcryptjs_1.default.genSalt(10);
        const hashedPassword = await bcryptjs_1.default.hash(password, salt);
        const newUser = {
            id: 'u_' + Math.random().toString(36).substr(2, 9),
            name,
            email: email.toLowerCase(),
            password: hashedPassword,
            role: 'member',
            membershipStatus: 'pending',
            joinedAt: new Date().toISOString()
        };
        db_1.db.addUser(newUser);
        const token = jsonwebtoken_1.default.sign({ id: newUser.id, email: newUser.email, role: newUser.role }, JWT_SECRET, { expiresIn: '7d' });
        const { password: _, ...userWithoutPassword } = newUser;
        res.status(201).json({
            token,
            user: userWithoutPassword
        });
    }
    catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});
// @route   POST /api/auth/login
// @desc    Login user & get token
router.post('/login', async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
        return res.status(400).json({ message: 'Please enter all fields' });
    }
    try {
        const users = db_1.db.getUsers();
        const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
        if (!user || !user.password) {
            return res.status(400).json({ message: 'Invalid credentials' });
        }
        const isMatch = await bcryptjs_1.default.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Invalid credentials' });
        }
        const token = jsonwebtoken_1.default.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
        const { password: _, ...userWithoutPassword } = user;
        res.json({
            token,
            user: userWithoutPassword
        });
    }
    catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});
// @route   GET /api/auth/profile
// @desc    Get user profile data
router.get('/profile', auth_1.authenticateToken, (req, res) => {
    try {
        if (!req.user)
            return res.status(401).json({ message: 'Not authorized' });
        const users = db_1.db.getUsers();
        const user = users.find(u => u.id === req.user?.id);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        const { password: _, ...userWithoutPassword } = user;
        res.json(userWithoutPassword);
    }
    catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});
exports.default = router;

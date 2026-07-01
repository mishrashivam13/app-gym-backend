"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const auth_1 = __importDefault(require("./routes/auth"));
const members_1 = __importDefault(require("./routes/members"));
const classes_1 = __importDefault(require("./routes/classes"));
const attendance_1 = __importDefault(require("./routes/attendance"));
const plans_1 = __importDefault(require("./routes/plans"));
const payments_1 = __importDefault(require("./routes/payments"));
const equipment_1 = __importDefault(require("./routes/equipment"));
// Load environment variables
dotenv_1.default.config();
const app = (0, express_1.default)();
const PORT = process.env.PORT || 5000;
// Middleware
app.use((0, cors_1.default)());
app.use(express_1.default.json());
// Request logging middleware
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
});
// Routes
app.use('/api/auth', auth_1.default);
app.use('/api/admin/members', members_1.default);
app.use('/api/classes', classes_1.default);
app.use('/api/attendance', attendance_1.default);
app.use('/api/plans', plans_1.default);
app.use('/api/payments', payments_1.default);
app.use('/api/admin/equipment', equipment_1.default);
// Health Check
app.get('/health', (req, res) => {
    res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});
// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Error occurred:', err.stack);
    res.status(500).json({
        message: 'An internal server error occurred',
        error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
});
// Start Server
app.listen(PORT, () => {
    console.log(`========================================`);
    console.log(` CENTRUMGYM BACKEND SERVER RUNNING       `);
    console.log(` Port: ${PORT}                          `);
    console.log(` Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(` Health Check: http://localhost:${PORT}/health`);
    console.log(`========================================`);
});

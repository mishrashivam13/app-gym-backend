"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.db = void 0;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const DB_PATH = path_1.default.join(__dirname, '..', '..', 'gym_data.json');
class LocalDB {
    data = {
        users: [],
        plans: [],
        classes: [],
        bookings: [],
        attendance: [],
        workoutPlans: [],
        dietPlans: [],
        payments: [],
        equipment: [],
        measurements: []
    };
    constructor() {
        this.load();
    }
    load() {
        try {
            if (fs_1.default.existsSync(DB_PATH)) {
                const fileContent = fs_1.default.readFileSync(DB_PATH, 'utf-8');
                this.data = JSON.parse(fileContent);
                // Ensure new table arrays exist for backward compatibility
                if (!this.data.payments)
                    this.data.payments = [];
                if (!this.data.equipment)
                    this.data.equipment = [];
                if (!this.data.measurements)
                    this.data.measurements = [];
            }
            else {
                this.seed();
            }
        }
        catch (error) {
            console.error('Error loading database, seeding fallback...', error);
            this.seed();
        }
    }
    save() {
        try {
            fs_1.default.writeFileSync(DB_PATH, JSON.stringify(this.data, null, 2), 'utf-8');
        }
        catch (error) {
            console.error('Error saving database:', error);
        }
    }
    seed() {
        console.log('Seeding initial CentrumGym database...');
        // Default membership plans
        const plans = [
            { id: 'p1', name: 'Basic Monthly', price: 49.99, durationMonths: 1, description: 'Access to gym equipment and lockers' },
            { id: 'p2', name: 'Premium Quarterly', price: 129.99, durationMonths: 3, description: 'Equipment + Group Classes + 1 Trainer consultation' },
            { id: 'p3', name: 'VIP Annual', price: 399.99, durationMonths: 12, description: 'Unlimited access + All classes + Personal Trainer' }
        ];
        // Default hashed passwords
        const salt = bcryptjs_1.default.genSaltSync(10);
        const adminPassword = bcryptjs_1.default.hashSync('admin123', salt);
        const memberPassword = bcryptjs_1.default.hashSync('member123', salt);
        const trainerPassword = bcryptjs_1.default.hashSync('trainer123', salt);
        const users = [
            {
                id: 'u1',
                name: 'CentrumGym Admin',
                email: 'admin@gym.com',
                password: adminPassword,
                role: 'admin',
                phone: '+919999999999',
                membershipStatus: 'active',
                joinedAt: new Date().toISOString()
            },
            {
                id: 'u2',
                name: 'John Member',
                email: 'member@gym.com',
                password: memberPassword,
                role: 'member',
                phone: '+918888888888',
                trainerId: 'u3',
                membershipStatus: 'active',
                membershipPlanId: 'p2',
                membershipExpiryDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
                joinedAt: new Date().toISOString()
            },
            {
                id: 'u3',
                name: 'Coach Sarah',
                email: 'trainer@gym.com',
                password: trainerPassword,
                role: 'trainer',
                phone: '+917777777777',
                membershipStatus: 'active',
                joinedAt: new Date().toISOString()
            }
        ];
        const today = new Date().toISOString().split('T')[0];
        const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        const classes = [
            { id: 'c1', title: 'Centrum Yoga Flow', trainerName: 'Coach Sarah', date: today, startTime: '08:00', endTime: '09:00', maxCapacity: 15, bookedCount: 1 },
            { id: 'c2', title: 'Centrum CrossFit', trainerName: 'Trainer Mike', date: today, startTime: '17:30', endTime: '18:30', maxCapacity: 12, bookedCount: 0 },
            { id: 'c3', title: 'Centrum Powerlifting', trainerName: 'Trainer Alex', date: tomorrow, startTime: '10:00', endTime: '11:30', maxCapacity: 8, bookedCount: 0 }
        ];
        const bookings = [
            { id: 'b1', classSessionId: 'c1', userId: 'u2', bookedAt: new Date().toISOString() }
        ];
        const attendance = [
            { id: 'a1', userId: 'u2', checkInTime: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), status: 'present' }
        ];
        const workoutPlans = [
            {
                id: 'w1',
                userId: 'u2',
                title: 'Centrum Hypertrophy (Push Day)',
                description: 'Focus on chest, shoulders, and triceps.',
                exercises: [
                    { name: 'Incline Bench Press', sets: 4, reps: 8, weight: '70 kg' },
                    { name: 'Military Overhead Press', sets: 3, reps: 10, weight: '45 kg' },
                    { name: 'Dumbbell Lateral Raises', sets: 4, reps: 12, weight: '12 kg each' }
                ]
            }
        ];
        const dietPlans = [
            {
                id: 'd1',
                userId: 'u2',
                title: 'Lean Bulking Macro Plan',
                description: 'High-protein diet to support recovery.',
                meals: [
                    { mealTime: 'Breakfast', items: 'Scrambled eggs, Toast, Fruit Bowl', calories: 550 },
                    { mealTime: 'Lunch', items: 'Grilled Chicken, Brown Rice, Avocado', calories: 800 }
                ]
            }
        ];
        const payments = [
            { id: 'pay1', userId: 'u2', amount: 129.99, date: today, status: 'paid', planName: 'Premium Quarterly' }
        ];
        const equipment = [
            { id: 'eq1', name: 'Centrum Treadmill T100', status: 'working', lastServiceDate: today },
            { id: 'eq2', name: 'Commercial Squat Rack S1', status: 'working', lastServiceDate: today },
            { id: 'eq3', name: 'Centrum Cable Crossover C4', status: 'maintenance', lastServiceDate: today }
        ];
        const measurements = [
            { id: 'm_1', userId: 'u2', weight: 78.5, bodyFat: 15.2, muscleMass: 38.0, loggedAt: today }
        ];
        this.data = { users, plans, classes, bookings, attendance, workoutPlans, dietPlans, payments, equipment, measurements };
        this.save();
    }
    // Getters
    getUsers() { return this.data.users; }
    getPlans() { return this.data.plans; }
    getClasses() { return this.data.classes; }
    getBookings() { return this.data.bookings; }
    getAttendance() { return this.data.attendance; }
    getWorkoutPlans() { return this.data.workoutPlans; }
    getDietPlans() { return this.data.dietPlans; }
    getPayments() { return this.data.payments; }
    getEquipment() { return this.data.equipment; }
    getMeasurements() { return this.data.measurements; }
    // Setters/Updates
    addUser(user) {
        this.data.users.push(user);
        this.save();
    }
    updateUser(id, updates) {
        const idx = this.data.users.findIndex(u => u.id === id);
        if (idx !== -1) {
            this.data.users[idx] = { ...this.data.users[idx], ...updates };
            this.save();
            return this.data.users[idx];
        }
        return null;
    }
    addPlan(plan) {
        this.data.plans.push(plan);
        this.save();
    }
    addClass(classSession) {
        this.data.classes.push(classSession);
        this.save();
    }
    updateClass(id, updates) {
        const idx = this.data.classes.findIndex(c => c.id === id);
        if (idx !== -1) {
            this.data.classes[idx] = { ...this.data.classes[idx], ...updates };
            this.save();
            return this.data.classes[idx];
        }
        return null;
    }
    addBooking(booking) {
        this.data.bookings.push(booking);
        const session = this.data.classes.find(c => c.id === booking.classSessionId);
        if (session) {
            session.bookedCount = (session.bookedCount || 0) + 1;
        }
        this.save();
    }
    removeBooking(bookingId) {
        const idx = this.data.bookings.findIndex(b => b.id === bookingId);
        if (idx !== -1) {
            const booking = this.data.bookings[idx];
            this.data.bookings.splice(idx, 1);
            const session = this.data.classes.find(c => c.id === booking.classSessionId);
            if (session) {
                session.bookedCount = Math.max(0, (session.bookedCount || 0) - 1);
            }
            this.save();
            return true;
        }
        return false;
    }
    addAttendance(attendance) {
        this.data.attendance.push(attendance);
        this.save();
    }
    setWorkoutPlan(plan) {
        const idx = this.data.workoutPlans.findIndex(w => w.userId === plan.userId);
        if (idx !== -1) {
            this.data.workoutPlans[idx] = plan;
        }
        else {
            this.data.workoutPlans.push(plan);
        }
        this.save();
    }
    setDietPlan(plan) {
        const idx = this.data.dietPlans.findIndex(d => d.userId === plan.userId);
        if (idx !== -1) {
            this.data.dietPlans[idx] = plan;
        }
        else {
            this.data.dietPlans.push(plan);
        }
        this.save();
    }
    // New modules updates
    addPayment(pay) {
        this.data.payments.push(pay);
        this.save();
    }
    addEquipment(eq) {
        this.data.equipment.push(eq);
        this.save();
    }
    updateEquipment(id, updates) {
        const idx = this.data.equipment.findIndex(e => e.id === id);
        if (idx !== -1) {
            this.data.equipment[idx] = { ...this.data.equipment[idx], ...updates };
            this.save();
            return this.data.equipment[idx];
        }
        return null;
    }
    addMeasurement(m) {
        this.data.measurements.push(m);
        this.save();
    }
}
exports.db = new LocalDB();

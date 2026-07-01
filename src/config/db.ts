import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';

export interface SalaryPayment {
  id: string;
  amount: number;
  payDate: string;
  status: 'paid' | 'pending';
}

export interface StaffAttendance {
  id: string;
  date: string;
  checkInTime: string;
  checkOutTime?: string;
  status: 'present' | 'absent' | 'leave';
}

export interface User {
  id: string;
  email: string;
  password?: string;
  name: string;
  phone?: string; // WhatsApp mobile phone number
  trainerId?: string; // Assigned trainer ID
  role: 'admin' | 'receptionist' | 'trainer' | 'member';
  membershipStatus: 'active' | 'expired' | 'pending';
  membershipPlanId?: string;
  membershipExpiryDate?: string;
  joinedAt: string;
  photoUrl?: string;
  idProofUrl?: string;
  personalTrainingAddon?: boolean;
  isDeactivated?: boolean;
  isFrozen?: boolean;
  freezeStartDate?: string;
  freezeEndDate?: string;
  salary?: number;
  salaryLogs?: SalaryPayment[];
  staffAttendance?: StaffAttendance[];
  height?: string;
  weight?: string;
  medicalConditions?: string;
  fitnessGoals?: string;
  dateOfBirth?: string;
}

export interface MembershipPlan {
  id: string;
  name: string;
  price: number;
  durationMonths: number;
  description: string;
}

export interface ClassSession {
  id: string;
  title: string;
  trainerName: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  maxCapacity: number;
  bookedCount: number;
}

export interface Booking {
  id: string;
  classSessionId: string;
  userId: string;
  bookedAt: string;
}

export interface Attendance {
  id: string;
  userId: string;
  checkInTime: string;
  status: 'present' | 'late';
}

export interface Exercise {
  name: string;
  sets: number;
  reps: number;
  weight?: string;
}

export interface WorkoutPlan {
  id: string;
  userId: string;
  title: string;
  description: string;
  exercises: Exercise[];
}

export interface Meal {
  mealTime: string; // e.g. "Breakfast"
  items: string; // e.g. "Oats, Eggs"
  calories: number;
}

export interface DietPlan {
  id: string;
  userId: string;
  title: string;
  description: string;
  meals: Meal[];
}

export interface Payment {
  id: string;
  userId: string;
  amount: number;
  amountPaid: number;
  amountDue: number;
  paymentMode: 'Cash' | 'Online' | 'Card' | 'UPI';
  date: string; // YYYY-MM-DD
  status: 'paid' | 'pending';
  planName: string;
}

export interface Equipment {
  id: string;
  name: string;
  status: 'working' | 'maintenance' | 'broken';
  lastServiceDate: string; // YYYY-MM-DD
}

export interface Measurement {
  id: string;
  userId: string;
  weight: number; // kg
  bodyFat?: number; // %
  muscleMass?: number; // kg
  loggedAt: string; // YYYY-MM-DD
}

interface DatabaseSchema {
  users: User[];
  plans: MembershipPlan[];
  classes: ClassSession[];
  bookings: Booking[];
  attendance: Attendance[];
  workoutPlans: WorkoutPlan[];
  dietPlans: DietPlan[];
  payments: Payment[];
  equipment: Equipment[];
  measurements: Measurement[];
}

const DB_PATH = path.join(__dirname, '..', '..', 'gym_data.json');

class LocalDB {
  public data: DatabaseSchema = {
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

  private load() {
    try {
      if (fs.existsSync(DB_PATH)) {
        const fileContent = fs.readFileSync(DB_PATH, 'utf-8');
        this.data = JSON.parse(fileContent);
        
        // Ensure new table arrays exist for backward compatibility
        if (!this.data.payments) this.data.payments = [];
        if (!this.data.equipment) this.data.equipment = [];
        if (!this.data.measurements) this.data.measurements = [];
      } else {
        this.seed();
      }
    } catch (error) {
      console.error('Error loading database, seeding fallback...', error);
      this.seed();
    }
  }

  public save() {
    try {
      fs.writeFileSync(DB_PATH, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (error) {
      console.error('Error saving database:', error);
    }
  }

  private seed() {
    console.log('Seeding initial CentrumGym database...');
    
    // Default membership plans
    const plans: MembershipPlan[] = [
      { id: 'p1', name: 'Basic Monthly', price: 49.99, durationMonths: 1, description: 'Access to gym equipment and lockers' },
      { id: 'p2', name: 'Premium Quarterly', price: 129.99, durationMonths: 3, description: 'Equipment + Group Classes + 1 Trainer consultation' },
      { id: 'p3', name: 'VIP Annual', price: 399.99, durationMonths: 12, description: 'Unlimited access + All classes + Personal Trainer' }
    ];

    // Default hashed passwords
    const salt = bcrypt.genSaltSync(10);
    const adminPassword = bcrypt.hashSync('admin123', salt);
    const memberPassword = bcrypt.hashSync('member123', salt);
    const trainerPassword = bcrypt.hashSync('trainer123', salt);
    const receptionistPassword = bcrypt.hashSync('receptionist123', salt);

    const users: User[] = [
      {
        id: 'u1',
        name: 'CentrumGym Admin',
        email: 'admin@gym.com',
        password: adminPassword,
        role: 'admin',
        phone: '+919999999999',
        membershipStatus: 'active',
        joinedAt: new Date().toISOString(),
        dateOfBirth: '1990-07-01' // Birthday today!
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
        membershipExpiryDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(), // Expiring in 2 days!
        joinedAt: new Date().toISOString(),
        dateOfBirth: '1995-07-03' // Birthday in 2 days!
      },
      {
        id: 'u3',
        name: 'Coach Sarah',
        email: 'trainer@gym.com',
        password: trainerPassword,
        role: 'trainer',
        phone: '+917777777777',
        membershipStatus: 'active',
        joinedAt: new Date().toISOString(),
        salary: 1800,
        dateOfBirth: '1992-07-05', // Birthday in 4 days!
        staffAttendance: [
          { id: 'sa1', date: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0], checkInTime: '08:55', checkOutTime: '17:02', status: 'present' },
          { id: 'sa2', date: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString().split('T')[0], checkInTime: '09:02', checkOutTime: '17:00', status: 'present' }
        ],
        salaryLogs: [
          { id: 'sl1', amount: 1800, payDate: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], status: 'paid' }
        ]
      },
      {
        id: 'u_rec1',
        name: 'Alice Receptionist',
        email: 'receptionist@gym.com',
        password: receptionistPassword,
        role: 'receptionist',
        phone: '+917777777778',
        membershipStatus: 'active',
        joinedAt: new Date().toISOString(),
        salary: 1200,
        dateOfBirth: '1996-07-10',
        staffAttendance: [
          { id: 'sa3', date: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0], checkInTime: '08:50', checkOutTime: '17:05', status: 'present' }
        ],
        salaryLogs: [
          { id: 'sl2', amount: 1200, payDate: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], status: 'paid' }
        ]
      }
    ];

    const today = new Date().toISOString().split('T')[0];
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    const classes: ClassSession[] = [
      { id: 'c1', title: 'Centrum Yoga Flow', trainerName: 'Coach Sarah', date: today, startTime: '08:00', endTime: '09:00', maxCapacity: 15, bookedCount: 1 },
      { id: 'c2', title: 'Centrum CrossFit', trainerName: 'Trainer Mike', date: today, startTime: '17:30', endTime: '18:30', maxCapacity: 12, bookedCount: 0 },
      { id: 'c3', title: 'Centrum Powerlifting', trainerName: 'Trainer Alex', date: tomorrow, startTime: '10:00', endTime: '11:30', maxCapacity: 8, bookedCount: 0 }
    ];

    const bookings: Booking[] = [
      { id: 'b1', classSessionId: 'c1', userId: 'u2', bookedAt: new Date().toISOString() }
    ];

    const attendance: Attendance[] = [
      { id: 'a1', userId: 'u2', checkInTime: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), status: 'present' }
    ];

    const workoutPlans: WorkoutPlan[] = [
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

    const dietPlans: DietPlan[] = [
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

const payments: Payment[] = [
  {
    id: 'pay1',
    userId: 'u2',
    amount: 129.99,
    amountPaid: 129.99,
    amountDue: 0,
    paymentMode: 'Online',
    date: today,
    status: 'paid',
    planName: 'Premium Quarterly'
  }
];

    const equipment: Equipment[] = [
      { id: 'eq1', name: 'Centrum Treadmill T100', status: 'working', lastServiceDate: today },
      { id: 'eq2', name: 'Commercial Squat Rack S1', status: 'working', lastServiceDate: today },
      { id: 'eq3', name: 'Centrum Cable Crossover C4', status: 'maintenance', lastServiceDate: today }
    ];

    const measurements: Measurement[] = [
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
  addUser(user: User) {
    this.data.users.push(user);
    this.save();
  }

  updateUser(id: string, updates: Partial<User>) {
    const idx = this.data.users.findIndex(u => u.id === id);
    if (idx !== -1) {
      this.data.users[idx] = { ...this.data.users[idx], ...updates };
      this.save();
      return this.data.users[idx];
    }
    return null;
  }

  addPlan(plan: MembershipPlan) {
    this.data.plans.push(plan);
    this.save();
  }

  addClass(classSession: ClassSession) {
    this.data.classes.push(classSession);
    this.save();
  }

  updateClass(id: string, updates: Partial<ClassSession>) {
    const idx = this.data.classes.findIndex(c => c.id === id);
    if (idx !== -1) {
      this.data.classes[idx] = { ...this.data.classes[idx], ...updates };
      this.save();
      return this.data.classes[idx];
    }
    return null;
  }

  addBooking(booking: Booking) {
    this.data.bookings.push(booking);
    const session = this.data.classes.find(c => c.id === booking.classSessionId);
    if (session) {
      session.bookedCount = (session.bookedCount || 0) + 1;
    }
    this.save();
  }

  removeBooking(bookingId: string) {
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

  addAttendance(attendance: Attendance) {
    this.data.attendance.push(attendance);
    this.save();
  }

  setWorkoutPlan(plan: WorkoutPlan) {
    const idx = this.data.workoutPlans.findIndex(w => w.userId === plan.userId);
    if (idx !== -1) {
      this.data.workoutPlans[idx] = plan;
    } else {
      this.data.workoutPlans.push(plan);
    }
    this.save();
  }

  setDietPlan(plan: DietPlan) {
    const idx = this.data.dietPlans.findIndex(d => d.userId === plan.userId);
    if (idx !== -1) {
      this.data.dietPlans[idx] = plan;
    } else {
      this.data.dietPlans.push(plan);
    }
    this.save();
  }

  // New modules updates
  addPayment(pay: Payment) {
    this.data.payments.push(pay);
    this.save();
  }

  addEquipment(eq: Equipment) {
    this.data.equipment.push(eq);
    this.save();
  }

  updateEquipment(id: string, updates: Partial<Equipment>) {
    const idx = this.data.equipment.findIndex(e => e.id === id);
    if (idx !== -1) {
      this.data.equipment[idx] = { ...this.data.equipment[idx], ...updates };
      this.save();
      return this.data.equipment[idx];
    }
    return null;
  }

  addMeasurement(m: Measurement) {
    this.data.measurements.push(m);
    this.save();
  }
}

export const db = new LocalDB();

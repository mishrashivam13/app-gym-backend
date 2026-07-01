import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/auth';
import memberRoutes from './routes/members';
import classRoutes from './routes/classes';
import attendanceRoutes from './routes/attendance';
import planRoutes from './routes/plans';
import paymentsRoutes from './routes/payments';
import equipmentRoutes from './routes/equipment';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Request logging middleware
app.use((req: Request, res: Response, next: NextFunction) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/admin/members', memberRoutes);
app.use('/api/classes', classRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/plans', planRoutes);
app.use('/api/payments', paymentsRoutes);
app.use('/api/admin/equipment', equipmentRoutes);

// Health Check
app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

// Error handling middleware
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error('Error occurred:', err.stack);
  res.status(500).json({
    message: 'An internal server error occurred',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

import { db } from './config/db';
import { sendWhatsAppAlert } from './utils/whatsapp';

// Start Server
app.listen(PORT, () => {
  console.log(`========================================`);
  console.log(` CENTRUMGYM BACKEND SERVER RUNNING       `);
  console.log(` Port: ${PORT}                          `);
  console.log(` Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(` Health Check: http://localhost:${PORT}/health`);
  console.log(`========================================`);

  // Run automated membership expiry checks on server start
  setTimeout(() => {
    try {
      console.log('[Auto-Check] Running startup membership expiration checks...');
      const users = db.getUsers();
      const now = new Date();
      const threeDaysFromNow = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);

      const expiringSoonUsers = users.filter(u => {
        if (u.role === 'member' && u.phone && u.membershipExpiryDate && u.membershipStatus === 'active') {
          const expiry = new Date(u.membershipExpiryDate);
          return expiry > now && expiry <= threeDaysFromNow;
        }
        return false;
      });

      if (expiringSoonUsers.length > 0) {
        console.log(`[Auto-Check] Found ${expiringSoonUsers.length} members expiring in the next 3 days. Sending alerts...`);
        expiringSoonUsers.forEach(u => {
          if (u.phone && u.membershipExpiryDate) {
            const expiryStr = new Date(u.membershipExpiryDate).toDateString();
            const msg = `Hello ${u.name}! This is an automated friendly reminder from *CentrumGym* 🏋️. Your membership is set to expire soon on *${expiryStr}*. 

Please visit the reception or renew your subscription plan. Thank you!`;
            sendWhatsAppAlert(u.phone, msg).catch(err => {
              console.error(`[Auto-Check] Automated expiry reminder failed for ${u.name}:`, err);
            });
          }
        });
      } else {
        console.log('[Auto-Check] No memberships expiring in the next 3 days.');
      }
    } catch (e) {
      console.error('[Auto-Check] Error checking expirations:', e);
    }
  }, 3000);
});

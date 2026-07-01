import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import { db, User } from '../config/db';
import { authenticateToken, requireRole, AuthRequest } from '../middleware/auth';
import { sendWhatsAppAlert } from '../utils/whatsapp';

const router = Router();

// Apply admin or trainer restriction to all member management routes
router.use(authenticateToken);
router.use(requireRole(['admin', 'trainer']));

// @route   GET /api/admin/members
// @desc    Get all members
router.get('/', (req: AuthRequest, res: Response) => {
  try {
    const users = db.getUsers();
    // Return all users except admin (roles: member, trainer, receptionist)
    const members = users
      .filter(u => u.role !== 'admin')
      .map(({ password, ...user }) => user);
    
    res.json(members);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/admin/members
// @desc    Add a new member manually (Admin/Trainer)
router.post('/', async (req: AuthRequest, res: Response) => {
  const { name, email, password, phone, trainerId, membershipPlanId, membershipExpiryDate, membershipStatus, photoUrl, idProofUrl, personalTrainingAddon, isDeactivated, isFrozen, freezeStartDate, freezeEndDate, salary, role } = req.body;

  if (!name || !email) {
    return res.status(400).json({ message: 'Name and email are required' });
  }

  try {
    const users = db.getUsers();
    const existing = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (existing) {
      return res.status(400).json({ message: 'Email already registered' });
    }

    const defaultPass = password || 'member123';
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(defaultPass, salt);

    const targetRole = role || 'member';
    const isStaff = targetRole === 'trainer' || targetRole === 'receptionist';
    const idPrefix = targetRole === 'trainer' ? 't_' : targetRole === 'receptionist' ? 'r_' : 'u_';

    const newMember: User = {
      id: idPrefix + Math.random().toString(36).substr(2, 9),
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      phone: phone || undefined,
      trainerId: isStaff ? undefined : (trainerId || undefined),
      role: targetRole,
      membershipStatus: isStaff ? 'active' : (membershipStatus || 'pending'),
      membershipPlanId: isStaff ? undefined : (membershipPlanId || undefined),
      membershipExpiryDate: isStaff ? undefined : (membershipExpiryDate || undefined),
      joinedAt: new Date().toISOString(),
      photoUrl: photoUrl || undefined,
      idProofUrl: idProofUrl || undefined,
      personalTrainingAddon: isStaff ? false : (personalTrainingAddon === true),
      isDeactivated: isDeactivated === true,
      isFrozen: isFrozen === true,
      freezeStartDate: freezeStartDate || undefined,
      freezeEndDate: freezeEndDate || undefined,
      salary: isStaff && salary ? Number(salary) : undefined,
      salaryLogs: isStaff ? [] : undefined,
      staffAttendance: isStaff ? [] : undefined
    };

    db.addUser(newMember);

    // Send WhatsApp notification if phone number is provided
    if (phone) {
      const roleText = targetRole === 'trainer' ? 'Trainer Staff' : targetRole === 'receptionist' ? 'Receptionist Staff' : 'Member';
      const msg = `Hello ${name}! Welcome to *CentrumGym* 🏋️. Your account has been registered successfully as a *${roleText}*.
      
Login Details:
📧 Email: ${email.toLowerCase()}
🔑 Password: ${defaultPass}
🛡️ Role: ${newMember.role.toUpperCase()}

Download the app and start training today!`;

      // Trigger Twilio async
      sendWhatsAppAlert(phone, msg).catch(err => {
        console.error('Failed to trigger WhatsApp alert async:', err);
      });
    }

    const { password: _, ...memberWithoutPassword } = newMember;
    res.status(201).json(memberWithoutPassword);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/admin/members/:id/reset-password
// @desc    Reset a member's password and send WhatsApp notification
router.post('/:id/reset-password', async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { newPassword } = req.body;

  try {
    const users = db.getUsers();
    const member = users.find(u => u.id === id && (u.role === 'member' || u.role === 'trainer'));
    if (!member) {
      return res.status(404).json({ message: 'User profile not found' });
    }

    const generatedPassword = newPassword || 'reset' + Math.floor(1000 + Math.random() * 9000);
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(generatedPassword, salt);

    // Save in DB
    db.updateUser(id, { password: hashedPassword });

    // Send WhatsApp alert if member has registered phone
    if (member.phone) {
      const msg = `Hello ${member.name}!
      
Your *CentrumGym* account password has been reset by the administrator.

📧 Email: ${member.email}
🔑 New Password: ${generatedPassword}

Please log in and update your password immediately.`;

      sendWhatsAppAlert(member.phone, msg).catch(err => {
        console.error('Failed to send reset WhatsApp notification async:', err);
      });
    }

    res.json({ 
      message: 'Password reset successful', 
      newPassword: generatedPassword 
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/admin/members/:id
// @desc    Update a member's status, plan, or details
router.put('/:id', (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { name, email, phone, trainerId, membershipStatus, membershipPlanId, membershipExpiryDate, photoUrl, idProofUrl, personalTrainingAddon, isDeactivated, isFrozen, freezeStartDate, freezeEndDate, height, weight, medicalConditions, fitnessGoals } = req.body;

  try {
    const users = db.getUsers();
    const member = users.find(u => u.id === id && (u.role === 'member' || u.role === 'trainer'));
    if (!member) {
      return res.status(404).json({ message: 'User not found' });
    }

    const updates: Partial<User> = {};
    if (name !== undefined) updates.name = name;
    if (email !== undefined) updates.email = email.toLowerCase();
    if (phone !== undefined) updates.phone = phone;
    if (trainerId !== undefined) updates.trainerId = trainerId;
    if (membershipStatus !== undefined) updates.membershipStatus = membershipStatus;
    if (membershipPlanId !== undefined) updates.membershipPlanId = membershipPlanId;
    if (membershipExpiryDate !== undefined) updates.membershipExpiryDate = membershipExpiryDate;
    if (photoUrl !== undefined) updates.photoUrl = photoUrl;
    if (idProofUrl !== undefined) updates.idProofUrl = idProofUrl;
    if (personalTrainingAddon !== undefined) updates.personalTrainingAddon = personalTrainingAddon;
    if (isDeactivated !== undefined) updates.isDeactivated = isDeactivated;
    if (isFrozen !== undefined) updates.isFrozen = isFrozen;
    if (freezeStartDate !== undefined) updates.freezeStartDate = freezeStartDate;
    if (freezeEndDate !== undefined) updates.freezeEndDate = freezeEndDate;
    if (height !== undefined) updates.height = height;
    if (weight !== undefined) updates.weight = weight;
    if (medicalConditions !== undefined) updates.medicalConditions = medicalConditions;
    if (fitnessGoals !== undefined) updates.fitnessGoals = fitnessGoals;

    const updated = db.updateUser(id, updates);
    if (!updated) {
      return res.status(400).json({ message: 'Could not update user' });
    }

    const { password: _, ...updatedWithoutPassword } = updated;
    res.json(updatedWithoutPassword);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/admin/members/:id
// @desc    Delete a member
router.delete('/:id', (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  try {
    const users = db.getUsers();
    const memberIdx = users.findIndex(u => u.id === id && (u.role === 'member' || u.role === 'trainer'));
    if (memberIdx === -1) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Delete bookings
    const bookings = db.getBookings();
    const updatedBookings = bookings.filter(b => b.userId !== id);
    (db as any).data.bookings = updatedBookings;

    // Delete attendance
    const attendance = db.getAttendance();
    const updatedAttendance = attendance.filter(a => a.userId !== id);
    (db as any).data.attendance = updatedAttendance;

    // Delete plans
    const workoutPlans = db.getWorkoutPlans();
    const updatedWorkouts = workoutPlans.filter(w => w.userId !== id);
    (db as any).data.workoutPlans = updatedWorkouts;

    const dietPlans = db.getDietPlans();
    const updatedDiets = dietPlans.filter(d => d.userId !== id);
    (db as any).data.dietPlans = updatedDiets;

    // Remove user
    users.splice(memberIdx, 1);
    (db as any).save();

    res.json({ message: 'Member deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/admin/members/:id/staff-attendance
// @desc    Log a staff attendance entry
router.post('/:id/staff-attendance', (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { date, status, checkInTime, checkOutTime } = req.body;

  try {
    const users = db.getUsers();
    const staff = users.find(u => u.id === id && (u.role === 'trainer' || u.role === 'receptionist'));
    if (!staff) {
      return res.status(404).json({ message: 'Staff member not found' });
    }

    if (!staff.staffAttendance) staff.staffAttendance = [];

    const newLog = {
      id: 'sa_' + Math.random().toString(36).substr(2, 9),
      date: date || new Date().toISOString().split('T')[0],
      checkInTime: checkInTime || '09:00',
      checkOutTime: checkOutTime || '17:00',
      status: status || 'present'
    };

    staff.staffAttendance.push(newLog);
    db.updateUser(id, { staffAttendance: staff.staffAttendance });

    res.status(201).json(newLog);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/admin/members/:id/payouts
// @desc    Log a staff salary payment payout
router.post('/:id/payouts', (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { amount, status, payDate } = req.body;

  try {
    const users = db.getUsers();
    const staff = users.find(u => u.id === id && (u.role === 'trainer' || u.role === 'receptionist'));
    if (!staff) {
      return res.status(404).json({ message: 'Staff member not found' });
    }

    if (!staff.salaryLogs) staff.salaryLogs = [];

    const newLog = {
      id: 'sl_' + Math.random().toString(36).substr(2, 9),
      amount: amount || staff.salary || 1000,
      payDate: payDate || new Date().toISOString().split('T')[0],
      status: status || 'paid'
    };

    staff.salaryLogs.push(newLog);
    db.updateUser(id, { salaryLogs: staff.salaryLogs });

    res.status(201).json(newLog);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/admin/members/bulk-whatsapp
// @desc    Send bulk WhatsApp message to all members (Admin only)
router.post('/bulk-whatsapp', (req: AuthRequest, res: Response) => {
  const { message } = req.body;

  if (!message) {
    return res.status(400).json({ message: 'Message content is required' });
  }

  try {
    const users = db.getUsers();
    // Retrieve users with a phone number (members/trainers)
    const targets = users.filter(u => u.phone && u.role !== 'admin');

    if (targets.length === 0) {
      return res.status(400).json({ message: 'No registered members with phone numbers found' });
    }

    // Call twilio for all of them
    const promises = targets.map(u => {
      if (u.phone) {
        return sendWhatsAppAlert(u.phone, message).catch(err => {
          console.error(`Bulk WA failed for ${u.name} (${u.phone}):`, err);
        });
      }
      return Promise.resolve();
    });

    Promise.all(promises).then(() => {
      console.log(`[Bulk WhatsApp] Sent bulk alert to ${targets.length} users.`);
    });

    res.json({ message: `Bulk message broadcast started to ${targets.length} recipients.` });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/admin/members/check-expirations
// @desc    Manually trigger expiration check and send WhatsApp alerts to users whose plan expires in next 3 days
router.post('/check-expirations', (req: AuthRequest, res: Response) => {
  try {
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

    if (expiringSoonUsers.length === 0) {
      return res.json({ message: 'No memberships expiring in the next 3 days.' });
    }

    expiringSoonUsers.forEach(u => {
      if (u.phone && u.membershipExpiryDate) {
        const expiryStr = new Date(u.membershipExpiryDate).toDateString();
        const msg = `Hello ${u.name}! This is a friendly reminder from *CentrumGym* 🏋️. Your membership is set to expire soon on *${expiryStr}*. 

Please visit the reception or use our dashboard link to renew your subscription plan. Thank you!`;
        
        sendWhatsAppAlert(u.phone, msg).catch(err => {
          console.error(`Automated expiry reminder failed for ${u.name}:`, err);
        });
      }
    });

    res.json({ message: `Sent automated renewal alerts to ${expiringSoonUsers.length} members expiring in the next 3 days.` });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/admin/members/:id/birthday-wish
// @desc    Send a birthday wish message to a member
router.post('/:id/birthday-wish', (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  try {
    const users = db.getUsers();
    const user = users.find(u => u.id === id);
    if (!user || !user.phone) {
      return res.status(404).json({ message: 'User or phone number not found' });
    }

    const msg = `Happy Birthday ${user.name}! 🎂 CentrumGym wishes you a fantastic year ahead filled with health, strength, and success! 🏋️‍♀️`;
    sendWhatsAppAlert(user.phone, msg).catch(err => {
      console.error(`Birthday wish failed for ${user.name}:`, err);
    });

    res.json({ message: `Birthday wish sent to ${user.name} via WhatsApp.` });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;

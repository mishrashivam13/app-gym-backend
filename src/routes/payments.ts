import { Router, Response } from 'express';
import { db, Payment } from '../config/db';
import { authenticateToken, requireRole, AuthRequest } from '../middleware/auth';

const router = Router();

router.use(authenticateToken);

// @route   GET /api/payments
// @desc    Get current member's payments history
router.get('/', (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
    
    const logs = db.getPayments()
      .filter(p => p.userId === req.user?.id)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      
    res.json(logs);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/payments/admin
// @desc    Get all gym payments logs (Admin only)
router.get('/admin', requireRole(['admin', 'trainer']), (req: AuthRequest, res: Response) => {
  try {
    const payments = db.getPayments();
    const users = db.getUsers();

    const results = payments.map(p => {
      const u = users.find(user => user.id === p.userId);
      return {
        ...p,
        memberName: u ? u.name : 'Unknown Member',
        memberEmail: u ? u.email : 'N/A'
      };
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    res.json(results);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/payments/admin
// @desc    Record a member payment invoice (Admin only)
router.post('/admin', requireRole(['admin', 'trainer']), (req: AuthRequest, res: Response) => {
  const { userId, amount, planName, status, amountPaid, amountDue, paymentMode } = req.body;

  if (!userId || !amount || !planName) {
    return res.status(400).json({ message: 'Please enter all payment fields' });
  }

  try {
    const users = db.getUsers();
    const userExists = users.some(u => u.id === userId && u.role === 'member');
    if (!userExists) {
      return res.status(404).json({ message: 'Member profile not found' });
    }

    const finalAmountPaid = amountPaid !== undefined ? Number(amountPaid) : Number(amount);
    const finalAmountDue = amountDue !== undefined ? Number(amountDue) : (Number(amount) - finalAmountPaid);
    const finalStatus = finalAmountDue <= 0 ? 'paid' : 'pending';

    const newPayment: Payment = {
      id: 'pay_' + Math.random().toString(36).substr(2, 9),
      userId,
      amount: Number(amount),
      amountPaid: finalAmountPaid,
      amountDue: finalAmountDue,
      paymentMode: paymentMode || 'Cash',
      date: new Date().toISOString().split('T')[0],
      status: finalStatus,
      planName
    };

    db.addPayment(newPayment);
    res.status(201).json(newPayment);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;

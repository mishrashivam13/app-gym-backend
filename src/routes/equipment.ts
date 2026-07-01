import { Router, Response } from 'express';
import { db, Equipment } from '../config/db';
import { authenticateToken, requireRole, AuthRequest } from '../middleware/auth';

const router = Router();

router.use(authenticateToken);

// @route   GET /api/admin/equipment
// @desc    Get all gym equipment inventory (All authenticated users can view)
router.get('/', (req: AuthRequest, res: Response) => {
  try {
    const logs = db.getEquipment();
    res.json(logs);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Apply write restrictions to admin or trainers
router.use(requireRole(['admin', 'trainer']));

// @route   POST /api/admin/equipment
// @desc    Add a new gym equipment item
router.post('/', (req: AuthRequest, res: Response) => {
  const { name, status } = req.body;

  if (!name) {
    return res.status(400).json({ message: 'Equipment name is required' });
  }

  try {
    const newEq: Equipment = {
      id: 'eq_' + Math.random().toString(36).substr(2, 9),
      name,
      status: status || 'working',
      lastServiceDate: new Date().toISOString().split('T')[0]
    };

    db.addEquipment(newEq);
    res.status(201).json(newEq);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/admin/equipment/:id
// @desc    Update status of an equipment item
router.put('/:id', (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!status) {
    return res.status(400).json({ message: 'Equipment status is required' });
  }

  try {
    const updated = db.updateEquipment(id, { 
      status, 
      lastServiceDate: new Date().toISOString().split('T')[0] 
    });

    if (!updated) {
      return res.status(404).json({ message: 'Equipment item not found' });
    }

    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;

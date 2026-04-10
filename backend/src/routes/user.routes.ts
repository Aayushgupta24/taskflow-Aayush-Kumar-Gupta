import { Router } from 'express';
import { query } from '../config/db.js';
import { authenticateToken } from '../middleware/auth.middleware.js';

const router = Router();

// Protect all user routes
router.use(authenticateToken as any);

router.get('/', async (req, res) => {
  try {
    const result = await query('SELECT id, name, email FROM users ORDER BY name ASC');
    res.status(200).json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'internal_server_error' });
  }
});

export default router;

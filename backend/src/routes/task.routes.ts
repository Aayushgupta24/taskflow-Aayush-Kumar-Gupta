import { Router } from 'express';
import { getTasks, createTask, updateTask, deleteTask } from '../controllers/task.controller.js';
import { authenticateToken } from '../middleware/auth.middleware.js';
import { authorizeTaskAccess, authorizeProjectOwner } from '../middleware/authorization.middleware.js';

const router = Router();

// Apply auth to all task routes
router.use(authenticateToken as any);

router.get('/', getTasks as any);

// Only project owner can create tasks in this schema
router.post('/', authorizeProjectOwner as any, createTask as any);

// Ownership required for these
router.put('/:id', authorizeTaskAccess as any, updateTask as any);
router.delete('/:id', authorizeTaskAccess as any, deleteTask as any);

export default router;

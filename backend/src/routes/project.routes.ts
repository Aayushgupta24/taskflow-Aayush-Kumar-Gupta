import { Router } from 'express';
import { getProjects, createProject, getProjectById, updateProject, deleteProject, getProjectStats } from '../controllers/project.controller.js';
import { authenticateToken } from '../middleware/auth.middleware.js';
import { authorizeProjectOwner } from '../middleware/authorization.middleware.js';

const router = Router();

// Apply auth to all project routes
router.use(authenticateToken as any);

router.get('/', getProjects as any);
router.post('/', createProject as any);
router.get('/:id', getProjectById as any);
router.get('/:id/stats', getProjectStats as any);

// Ownership required for these
router.put('/:id', authorizeProjectOwner as any, updateProject as any);
router.delete('/:id', authorizeProjectOwner as any, deleteProject as any);

export default router;

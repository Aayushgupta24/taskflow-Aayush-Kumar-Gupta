import { Response, NextFunction } from 'express';
import { AuthRequest } from './auth.middleware.js';
import { query } from '../config/db.js';
import pino from 'pino';

const logger = pino({
  transport: {
    target: 'pino-pretty',
  },
});

/**
 * Middleware to ensure the user is the owner of the project.
 */
export const authorizeProjectOwner = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const userId = req.user?.id;
  const projectId = req.params.id || req.body.project_id;

  if (!projectId) {
    return res.status(400).json({ error: 'bad_request', message: 'Project ID is required' });
  }

  try {
    const result = await query('SELECT owner_id FROM projects WHERE id = $1', [projectId]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'not_found', message: 'Project not found' });
    }

    if (result.rows[0].owner_id !== userId) {
      logger.warn(`Forbidden: User ${userId} attempted to access project ${projectId} owned by ${result.rows[0].owner_id}`);
      return res.status(403).json({ error: 'forbidden', message: 'Access denied: You do not own this project' });
    }

    next();
  } catch (error) {
    logger.error(`Error in authorizeProjectOwner: ${error}`);
    res.status(500).json({ error: 'internal_server_error' });
  }
};

/**
 * Middleware to ensure the user is allowed to update/delete a task.
 * Allowed if:
 * 1. User is the project owner.
 * 2. User is the task creator (if tracked).
 */
export const authorizeTaskAccess = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const userId = req.user?.id;
  const taskId = req.params.id;

  try {
    // Get task and its associated project's owner
    const result = await query(`
      SELECT t.*, p.owner_id as project_owner_id 
      FROM tasks t 
      JOIN projects p ON t.project_id = p.id 
      WHERE t.id = $1
    `, [taskId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'not_found', message: 'Task not found' });
    }

    const task = result.rows[0];
    const isProjectOwner = task.project_owner_id === userId;
    // Note: If task had a creator_id, we would check that too. 
    // For now, only project owner has full control in this schema.
    
    if (!isProjectOwner) {
      logger.warn(`Forbidden: User ${userId} attempted to modify task ${taskId}`);
      return res.status(403).json({ error: 'forbidden', message: 'Access denied: You do not have permission to modify this task' });
    }

    next();
  } catch (error) {
    logger.error(`Error in authorizeTaskAccess: ${error}`);
    res.status(500).json({ error: 'internal_server_error' });
  }
};

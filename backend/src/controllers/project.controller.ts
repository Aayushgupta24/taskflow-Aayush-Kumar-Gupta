import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware.js';
import { query } from '../config/db.js';
import pino from 'pino';

const logger = pino({
  transport: {
    target: 'pino-pretty',
  },
});

export const getProjects = async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 10;
  const offset = (page - 1) * limit;

  try {
    const result = await query(
      `SELECT 
        p.*, 
        count(*) OVER() AS full_count,
        (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id)::int as total_tasks,
        (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.status = 'done')::int as completed_tasks,
        (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.status != 'done')::int as active_tasks
      FROM projects p 
      WHERE owner_id = $1 
      ORDER BY created_at DESC 
      LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );
    const total = result.rows[0] ? parseInt(result.rows[0].full_count) : 0;
    
    res.status(200).json({
      data: result.rows.map(row => {
        const { full_count, ...project } = row;
        return project;
      }),
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    logger.error(`Error in getProjects: ${error}`);
    res.status(500).json({ error: 'internal_server_error' });
  }
};

export const createProject = async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;
  const { name, description } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'validation_failed', fields: { name: 'Project name is required' } });
  }

  try {
    const result = await query(
      'INSERT INTO projects (name, description, owner_id) VALUES ($1, $2, $3) RETURNING *',
      [name, description, userId]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    logger.error(`Error in createProject: ${error}`);
    res.status(500).json({ error: 'internal_server_error' });
  }
};

export const getProjectById = async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;
  const { id } = req.params;

  try {
    const result = await query(
      `SELECT 
        p.*,
        (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id)::int as total_tasks,
        (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.status = 'done')::int as completed_tasks,
        (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.status != 'done')::int as active_tasks
      FROM projects p 
      WHERE id = $1 AND owner_id = $2`, 
      [id, userId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'not_found', message: 'Project not found' });
    }
    res.status(200).json(result.rows[0]);
  } catch (error) {
    logger.error(`Error in getProjectById: ${error}`);
    res.status(500).json({ error: 'internal_server_error' });
  }
};

export const getProjectStats = async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;
  const { id } = req.params;

  try {
    // Check ownership (even for stats, though read-only, we enforce owner-only access in this schema)
    const projectCheck = await query('SELECT id FROM projects WHERE id = $1 AND owner_id = $2', [id, userId]);
    if (projectCheck.rows.length === 0) {
      return res.status(404).json({ error: 'not_found', message: 'Project not found' });
    }

    const statsResult = await query(
      `SELECT 
        status, 
        COUNT(*) as count 
       FROM tasks 
       WHERE project_id = $1 
       GROUP BY status`,
      [id]
    );

    const priorityResult = await query(
      `SELECT 
        priority, 
        COUNT(*) as count 
       FROM tasks 
       WHERE project_id = $1 
       GROUP BY priority`,
      [id]
    );

    res.status(200).json({
      status_distribution: statsResult.rows,
      priority_distribution: priorityResult.rows
    });
  } catch (error) {
    logger.error(`Error in getProjectStats: ${error}`);
    res.status(500).json({ error: 'internal_server_error' });
  }
};

export const updateProject = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { name, description } = req.body;

  try {
    // Authorization already handled by middleware
    const result = await query(
      'UPDATE projects SET name = COALESCE($1, name), description = COALESCE($2, description) WHERE id = $3 RETURNING *',
      [name, description, id]
    );
    res.status(200).json(result.rows[0]);
  } catch (error) {
    logger.error(`Error in updateProject: ${error}`);
    res.status(500).json({ error: 'internal_server_error' });
  }
};

export const deleteProject = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  try {
    // Authorization already handled by middleware
    await query('DELETE FROM projects WHERE id = $1', [id]);
    res.status(200).json({ message: 'Project deleted successfully' });
  } catch (error) {
    logger.error(`Error in deleteProject: ${error}`);
    res.status(500).json({ error: 'internal_server_error' });
  }
};

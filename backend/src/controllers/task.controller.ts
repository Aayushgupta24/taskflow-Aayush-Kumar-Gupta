import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware.js';
import { query } from '../config/db.js';
import pino from 'pino';

const logger = pino({
  transport: {
    target: 'pino-pretty',
  },
});

export const getTasks = async (req: AuthRequest, res: Response) => {
  const { projectId, status, priority, page, limit } = req.query;
  const p = parseInt(page as string) || 1;
  const l = parseInt(limit as string) || 50;
  const offset = (p - 1) * l;

  if (!projectId) {
    return res.status(400).json({ error: 'bad_request', message: 'Project ID is required' });
  }

  try {
    // Check if user has access to project (only owner in this simple schema)
    const projectCheck = await query('SELECT id FROM projects WHERE id = $1 AND owner_id = $2', [projectId, req.user?.id]);
    if (projectCheck.rows.length === 0) {
      return res.status(403).json({ error: 'forbidden', message: 'Unauthorized access to project tasks' });
    }

    let sql = `
      SELECT 
        t.*, 
        u.name as assignee_name,
        u.email as assignee_email,
        count(*) OVER() AS full_count 
      FROM tasks t
      LEFT JOIN users u ON t.assignee_id = u.id
      WHERE t.project_id = $1
    `;
    const params: any[] = [projectId];

    if (status) {
      params.push(status);
      sql += ` AND t.status = $${params.length}`;
    }

    if (priority) {
      params.push(priority);
      sql += ` AND t.priority = $${params.length}`;
    }

    sql += ` ORDER BY t.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(l, offset);

    const result = await query(sql, params);
    const total = result.rows[0] ? parseInt(result.rows[0].full_count) : 0;

    res.status(200).json({
      data: result.rows.map(row => {
        const { full_count, ...task } = row;
        return task;
      }),
      pagination: { total, page: p, limit: l, pages: Math.ceil(total / l) }
    });
  } catch (error) {
    logger.error(`Error in getTasks: ${error}`);
    res.status(500).json({ error: 'internal_server_error' });
  }
};

export const createTask = async (req: AuthRequest, res: Response) => {
  const { title, description, status, priority, project_id, assignee_id, due_date } = req.body;

  if (!title || !project_id) {
    return res.status(400).json({ error: 'validation_failed', message: 'Title and Project ID are required' });
  }

  try {
    const result = await query(
      'INSERT INTO tasks (title, description, status, priority, project_id, assignee_id, due_date) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
      [title, description, status || 'todo', priority || 'medium', project_id, assignee_id || null, due_date || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    logger.error(`Error in createTask: ${error}`);
    res.status(500).json({ error: 'internal_server_error' });
  }
};

export const updateTask = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { title, description, status, priority, assignee_id, due_date } = req.body;

  try {
    const result = await query(
      'UPDATE tasks SET title = COALESCE($1, title), description = COALESCE($2, description), status = COALESCE($3, status), priority = COALESCE($4, priority), assignee_id = $5, due_date = $6, updated_at = CURRENT_TIMESTAMP WHERE id = $7 RETURNING *',
      [title, description, status, priority, assignee_id, due_date, id]
    );
    res.status(200).json(result.rows[0]);
  } catch (error) {
    logger.error(`Error in updateTask: ${error}`);
    res.status(500).json({ error: 'internal_server_error' });
  }
};

export const deleteTask = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  try {
    await query('DELETE FROM tasks WHERE id = $1', [id]);
    res.status(200).json({ message: 'Task deleted successfully' });
  } catch (error) {
    logger.error(`Error in deleteTask: ${error}`);
    res.status(500).json({ error: 'internal_server_error' });
  }
};

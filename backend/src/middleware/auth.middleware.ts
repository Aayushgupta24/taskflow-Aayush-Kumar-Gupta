import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import pino from 'pino';
import { query } from '../config/db.js';

const logger = pino({
  transport: {
    target: 'pino-pretty',
  },
});

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
  };
}

/**
 * Middleware to authenticate requests using JWT.
 * Extracts token from Authorization: Bearer <token> header.
 */
export const authenticateToken = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    logger.warn(`Unauthorized access attempt: No token provided for ${req.method} ${req.url}`);
    return res.status(401).json({ error: 'unauthorized', message: 'Access token required' });
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    logger.error('JWT_SECRET is not defined in environment variables');
    return res.status(500).json({ error: 'internal_server_error' });
  }

  try {
    const decoded: any = jwt.verify(token, secret);
    
    // Check if user actually exists in the database
    // This is crucial for handling stale tokens after a database reset/seed
    const result = await query('SELECT id FROM users WHERE id = $1', [decoded.id]);
    
    if (result.rows.length === 0) {
      logger.warn(`Unauthorized access attempt: User ${decoded.id} no longer exists`);
      return res.status(401).json({ error: 'unauthorized', message: 'Invalid or expired token' });
    }

    // Attach decoded user to request object
    req.user = {
      id: decoded.id,
      email: decoded.email
    };
    
    next();
  } catch (err) {
    logger.warn(`Unauthorized access attempt: Invalid token for ${req.method} ${req.url}`);
    return res.status(401).json({ error: 'unauthorized', message: 'Invalid or expired token' });
  }
};

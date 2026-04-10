import bcrypt from 'bcrypt';
import pool from './config/db.js';

const seed = async () => {
  const client = await pool.connect();
  try {
    console.log('Seeding database...');
    
    // Clear existing data (reverse order of FKs)
    await client.query('DELETE FROM tasks');
    await client.query('DELETE FROM projects');
    await client.query('DELETE FROM users');

    // Create a user
    const password = await bcrypt.hash('password123', 12); // Cost 12 as requested
    const userResult = await client.query(
      'INSERT INTO users (name, email, password) VALUES ($1, $2, $3) RETURNING id',
      ['Demo User', 'test@example.com', password]
    );
    const userId = userResult.rows[0].id;

    // Create a project
    const projectResult = await client.query(
      'INSERT INTO projects (name, description, owner_id) VALUES ($1, $2, $3) RETURNING id',
      ['Production Project', 'A project to test production-ready features', userId]
    );
    const projectId = projectResult.rows[0].id;

    // Create tasks with different statuses
    await client.query(
      'INSERT INTO tasks (title, description, status, priority, project_id, assignee_id) VALUES ($1, $2, $3, $4, $5, $6)',
      ['Complete Security Audit', 'Ensure all endpoints are protected', 'done', 'high', projectId, userId]
    );
    await client.query(
      'INSERT INTO tasks (title, description, status, priority, project_id, assignee_id) VALUES ($1, $2, $3, $4, $5, $6)',
      ['Optimize Database', 'Add missing indexes and optimize queries', 'in_progress', 'medium', projectId, userId]
    );
    await client.query(
      'INSERT INTO tasks (title, description, status, priority, project_id, assignee_id) VALUES ($1, $2, $3, $4, $5, $6)',
      ['Write Integration Tests', 'Ensure auth flow works correctly', 'todo', 'low', projectId, userId]
    );

    console.log('Database seeded successfully!');
  } catch (error) {
    console.error('Error seeding database:', error);
  } finally {
    client.release();
    await pool.end();
  }
};

seed();

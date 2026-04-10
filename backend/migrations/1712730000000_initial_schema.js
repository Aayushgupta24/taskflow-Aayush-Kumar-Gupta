/* eslint-disable no-undef */

export const up = (pgm) => {
  pgm.createExtension('uuid-ossp', { ifNotExists: true });

  pgm.createTable('users', {
    id: { type: 'uuid', primaryKey: true, default: pgm.func('uuid_generate_v4()') },
    name: { type: 'varchar(255)', notNull: true },
    email: { type: 'varchar(255)', notNull: true, unique: true },
    password: { type: 'varchar(255)', notNull: true },
    created_at: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') },
  });

  pgm.createTable('projects', {
    id: { type: 'uuid', primaryKey: true, default: pgm.func('uuid_generate_v4()') },
    name: { type: 'varchar(255)', notNull: true },
    description: { type: 'text' },
    owner_id: { type: 'uuid', notNull: true, references: '"users"', onDelete: 'CASCADE' },
    created_at: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') },
  });

  pgm.addType('task_status', ['todo', 'in_progress', 'done']);
  pgm.addType('task_priority', ['low', 'medium', 'high']);

  pgm.createTable('tasks', {
    id: { type: 'uuid', primaryKey: true, default: pgm.func('uuid_generate_v4()') },
    title: { type: 'varchar(255)', notNull: true },
    description: { type: 'text' },
    status: { type: 'task_status', notNull: true, default: 'todo' },
    priority: { type: 'task_priority', notNull: true, default: 'medium' },
    project_id: { type: 'uuid', notNull: true, references: '"projects"', onDelete: 'CASCADE' },
    assignee_id: { type: 'uuid', references: '"users"', onDelete: 'SET NULL' },
    due_date: { type: 'timestamp' },
    created_at: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') },
    updated_at: { type: 'timestamp', notNull: true, default: pgm.func('current_timestamp') },
  });

  pgm.createIndex('tasks', 'project_id');
  pgm.createIndex('tasks', 'assignee_id');
};

export const down = (pgm) => {
  pgm.dropTable('tasks');
  pgm.dropType('task_status');
  pgm.dropType('task_priority');
  pgm.dropTable('projects');
  pgm.dropTable('users');
  pgm.dropExtension('uuid-ossp');
};

export interface User {
  id: string;
  name: string;
  email: string;
  created_at: string;
}

export type TaskStatus = 'todo' | 'in_progress' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high';

export interface Project {
  id: string;
  name: string;
  description: string | null;
  owner_id: string;
  total_tasks: number;
  completed_tasks: number;
  active_tasks: number;
  created_at: string;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  project_id: string;
  assignee_id: string | null;
  assignee_name: string | null;
  assignee_email: string | null;
  due_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectStats {
  status_distribution: { status: TaskStatus; count: string }[];
  priority_distribution: { priority: TaskPriority; count: string }[];
}

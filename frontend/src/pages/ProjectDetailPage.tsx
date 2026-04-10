import { useEffect, useState, useCallback, useMemo, FormEvent } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../api/client.js';
import { Project, Task, TaskStatus, TaskPriority, ProjectStats, User } from '../types/index.js';
import { 
  ChevronLeft, Plus, CheckCircle2, Clock, Trash2, Edit3, 
  BarChart3, TrendingUp, CheckCircle, 
  Users, Calendar, LayoutGrid, List, MessageSquare, MoreHorizontal, User as UserIcon
} from 'lucide-react';
import { TaskSkeleton } from '../components/Skeleton.js';
import { Button } from '../components/Button.js';
import toast from 'react-hot-toast';

const ProjectDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [stats, setStats] = useState<ProjectStats | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [filters, setFilters] = useState({ status: '', priority: '' });
  const [viewMode, setViewMode] = useState<'list' | 'board'>('list');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    status: 'todo' as TaskStatus,
    priority: 'medium' as TaskPriority,
    assignee_id: '' as string,
  });
  const navigate = useNavigate();

  const fetchProjectData = useCallback(async () => {
    try {
      const [projRes, tasksRes, statsRes, usersRes] = await Promise.all([
        api.get(`/projects/${id}`),
        api.get(`/tasks?projectId=${id}${filters.status ? `&status=${filters.status}` : ''}${filters.priority ? `&priority=${filters.priority}` : ''}`),
        api.get(`/projects/${id}/stats`),
        api.get('/users'),
      ]);
      setProject(projRes.data);
      setTasks(tasksRes.data.data);
      setStats(statsRes.data);
      setUsers(usersRes.data);
    } catch (err: any) {
      if (err.response?.status === 404) {
        navigate('/projects');
      } else {
        toast.error('Failed to load project details');
      }
    } finally {
      setLoading(false);
    }
  }, [id, navigate, filters]);

  useEffect(() => {
    fetchProjectData();
  }, [fetchProjectData]);

  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!formData.title.trim()) errors.title = 'Task title is required';
    if (formData.title.length > 255) errors.title = 'Title must be under 255 characters';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    
    setIsSubmitting(true);
    try {
      const payload = {
        ...formData,
        assignee_id: formData.assignee_id || null,
      };
      
      const assignedUser = users.find(u => u.id === payload.assignee_id);
      
      if (editingTask) {
        const previousTasks = [...tasks];
        // Optimistic update
        setTasks(prev => prev.map(t => t.id === editingTask.id ? { 
           ...t, 
           ...payload, 
           assignee_name: assignedUser?.name || null 
        } as Task : t));
        
        try {
          await api.put(`/tasks/${editingTask.id}`, payload);
          toast.success('Task updated successfully');
          api.get(`/projects/${id}/stats`).then(res => setStats(res.data));
        } catch (err: any) {
          setTasks(previousTasks); // Rollback
          throw err;
        }
      } else {
        const res = await api.post('/tasks', { ...payload, project_id: id });
        const newTask = { ...res.data, assignee_name: assignedUser?.name || null };
        setTasks(prev => [newTask, ...prev]);
        api.get(`/projects/${id}/stats`).then(res => setStats(res.data));
        toast.success('Task created successfully');
      }
      setIsModalOpen(false);
      setEditingTask(null);
      setFormData({ title: '', description: '', status: 'todo', priority: 'medium', assignee_id: '' });
      setFormErrors({});
    } catch (err: any) {
      const errorMessage = err.response?.data?.error || err.response?.data?.message || 'Failed to save task';
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStatusUpdate = async (taskId: string, newStatus: TaskStatus) => {
    const originalTasks = [...tasks];
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: newStatus } : t));
    
    try {
      await api.put(`/tasks/${taskId}`, { status: newStatus });
      api.get(`/projects/${id}/stats`).then(res => setStats(res.data));
      toast.success('Status updated', { icon: '✨', duration: 2000 });
    } catch (err) {
      setTasks(originalTasks);
      toast.error('Failed to update status');
    }
  };

  const handleEdit = (task: Task) => {
    setFormErrors({});
    setEditingTask(task);
    setFormData({
      title: task.title,
      description: task.description || '',
      status: task.status,
      priority: task.priority,
      assignee_id: task.assignee_id || '',
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (taskId: string) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    const originalTasks = [...tasks];
    setTasks(prev => prev.filter(t => t.id !== taskId));
    
    try {
      await api.delete(`/tasks/${taskId}`);
      api.get(`/projects/${id}/stats`).then(res => setStats(res.data));
      toast.success('Task deleted successfully');
    } catch (err) {
      setTasks(originalTasks); // Rollback
      toast.error('Failed to delete task');
    }
  };

  const groupedTasks = useMemo(() => {
    return {
      todo: tasks.filter(t => t.status === 'todo'),
      in_progress: tasks.filter(t => t.status === 'in_progress'),
      done: tasks.filter(t => t.status === 'done'),
    };
  }, [tasks]);

  const getPriorityStyles = (priority: TaskPriority) => {
    switch (priority) {
      case 'high': return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
      case 'medium': return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      default: return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
    }
  };

  // Generate a consistent color from user's name
  const getAvatarColor = (name: string) => {
    const colors = ['bg-blue-600', 'bg-emerald-600', 'bg-violet-600', 'bg-rose-600', 'bg-amber-600', 'bg-cyan-600'];
    const charCodeSum = name.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0);
    return colors[charCodeSum % colors.length];
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12 space-y-8 animate-in fade-in duration-500">
        <div className="space-y-4">
          <div className="h-6 w-24 bg-slate-800/50 animate-pulse rounded-lg"></div>
          <div className="h-12 w-3/4 bg-slate-800/50 animate-pulse rounded-xl"></div>
          <div className="h-6 w-1/2 bg-slate-800/50 animate-pulse rounded-lg"></div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
             <div key={i} className="h-24 bg-slate-800/50 animate-pulse rounded-2xl"></div>
          ))}
        </div>
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => <TaskSkeleton key={i} />)}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 sm:py-12">
      <Link
        to="/projects"
        className="group inline-flex items-center gap-2 text-sm text-slate-500 hover:text-white mb-10 transition-colors font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-lg pr-2"
      >
        <ChevronLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
        Back to Dashboard
      </Link>

      {project && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="mb-12">
          <header className="flex flex-col md:flex-row md:items-start md:justify-between gap-8 pb-10 border-b border-slate-800/60">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full bg-blue-500/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-blue-400 border border-blue-500/20">
                Active Workspace
              </div>
              <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-white leading-tight">
                {project.name}
              </h1>
              <p className="text-lg text-slate-400 max-w-2xl leading-relaxed">
                {project.description || 'Focus on your goals and track progress efficiently.'}
              </p>
              
              {/* Optional Team Members Display */}
              <div className="flex items-center gap-6 pt-2">
                <div className="flex -space-x-3">
                   {users.slice(0, 3).map((u, i) => (
                     <div key={u.id} title={u.name} className={`${getAvatarColor(u.name)} h-9 w-9 rounded-full border-2 border-slate-950 flex items-center justify-center text-xs font-bold text-white shadow-sm`}>
                       {u.name.charAt(0).toUpperCase()}
                     </div>
                   ))}
                   {users.length > 3 && (
                     <div className="h-9 w-9 rounded-full border-2 border-slate-950 bg-slate-800 flex items-center justify-center text-xs font-bold text-slate-400">
                       +{users.length - 3}
                     </div>
                   )}
                </div>
                <div className="h-4 w-[1px] bg-slate-800"></div>
                <div className="flex items-center gap-2 text-sm text-slate-500 font-medium">
                  <Users className="h-4 w-4" />
                  <span>{users.length} Team Members</span>
                </div>
              </div>
            </div>
            
            <Button
              onClick={() => {
                setEditingTask(null);
                setFormData({ title: '', description: '', status: 'todo', priority: 'medium', assignee_id: '' });
                setFormErrors({});
                setIsModalOpen(true);
              }}
              leftIcon={<Plus className="h-5 w-5" />}
              size="lg"
              className="md:mt-2 shadow-blue-600/10"
            >
              Add New Task
            </Button>
          </header>

          {stats && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8">
              <div className="group rounded-2xl border border-slate-800/60 bg-slate-900/20 p-5 backdrop-blur-sm hover:bg-slate-900/40 transition-all">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2 text-slate-500 text-[10px] font-bold uppercase tracking-widest text-blue-400">
                    <TrendingUp className="h-3.5 w-3.5" /> Progress
                  </div>
                  <span className="text-xl font-black text-white">
                    {Math.round((parseInt(stats.status_distribution.find(s => s.status === 'done')?.count || '0') / 
                                (stats.status_distribution.reduce((acc, s) => acc + parseInt(s.count), 0) || 1)) * 100)}%
                  </span>
                </div>
                <div className="h-1.5 w-full bg-slate-800/50 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-blue-500 rounded-full transition-all duration-700 ease-out"
                    style={{ width: `${Math.round((parseInt(stats.status_distribution.find(s => s.status === 'done')?.count || '0') / (stats.status_distribution.reduce((acc, s) => acc + parseInt(s.count), 0) || 1)) * 100)}%` }}
                  />
                </div>
              </div>
              <div className="rounded-2xl border border-slate-800/60 bg-slate-900/20 p-5 backdrop-blur-sm hover:bg-slate-900/40 transition-all">
                <div className="flex items-center gap-2 text-emerald-500 text-[10px] font-bold uppercase tracking-widest mb-2">
                  <CheckCircle className="h-3.5 w-3.5" /> Done
                </div>
                <div className="text-3xl font-black text-white">{stats.status_distribution.find(s => s.status === 'done')?.count || '0'}</div>
              </div>
              <div className="rounded-2xl border border-slate-800/60 bg-slate-900/20 p-5 backdrop-blur-sm hover:bg-slate-900/40 transition-all">
                <div className="flex items-center gap-2 text-amber-500 text-[10px] font-bold uppercase tracking-widest mb-2">
                  <Clock className="h-3.5 w-3.5" /> Active
                </div>
                <div className="text-3xl font-black text-white">{stats.status_distribution.find(s => s.status === 'in_progress')?.count || '0'}</div>
              </div>
              <div className="rounded-2xl border border-slate-800/60 bg-slate-900/20 p-5 backdrop-blur-sm hover:bg-slate-900/40 transition-all">
                <div className="flex items-center gap-2 text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-2">
                  <BarChart3 className="h-3.5 w-3.5" /> Total
                </div>
                <div className="text-3xl font-black text-white">{stats.status_distribution.reduce((acc, s) => acc + parseInt(s.count), 0)}</div>
              </div>
            </div>
          )}
        </motion.div>
      )}

      {/* Task Filters and View Switcher */}
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex p-1 rounded-xl bg-slate-900/50 border border-slate-800/60 shadow-inner">
            <button 
              onClick={() => setViewMode('list')}
              className={`p-2 rounded-lg transition-all ${viewMode === 'list' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-500 hover:text-slate-300'}`}
              aria-label="List view"
            >
              <List className="h-4 w-4" />
            </button>
            <button 
              onClick={() => setViewMode('board')}
              className={`p-2 rounded-lg transition-all ${viewMode === 'board' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-500 hover:text-slate-300'}`}
              aria-label="Board view"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
          </div>
          <div className="h-8 w-[1px] bg-slate-800 hidden sm:block"></div>
          
          <select 
            className="rounded-xl border border-slate-800/60 bg-slate-900/50 px-4 py-2.5 text-xs font-bold uppercase tracking-widest text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all cursor-pointer hover:border-slate-700"
            value={filters.status}
            onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
          >
            <option value="">All Status</option>
            <option value="todo">To Do</option>
            <option value="in_progress">In Progress</option>
            <option value="done">Done</option>
          </select>
          <select 
            className="rounded-xl border border-slate-800/60 bg-slate-900/50 px-4 py-2.5 text-xs font-bold uppercase tracking-widest text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all cursor-pointer hover:border-slate-700"
            value={filters.priority}
            onChange={(e) => setFilters(prev => ({ ...prev, priority: e.target.value }))}
          >
            <option value="">All Priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </div>
        
        {(filters.status || filters.priority) && (
          <button 
            onClick={() => setFilters({ status: '', priority: '' })}
            className="text-xs font-bold text-slate-500 hover:text-white underline underline-offset-4 transition-colors focus:outline-none focus-visible:ring-2 rounded focus-visible:ring-blue-500"
          >
            Clear Filters
          </button>
        )}
      </div>

      {tasks.length === 0 ? (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }} 
          animate={{ opacity: 1, scale: 1 }} 
          className="flex flex-col items-center justify-center rounded-[2.5rem] border-2 border-dashed border-slate-800/60 bg-slate-900/10 py-24 sm:py-32 text-center"
        >
          <div className="h-20 w-20 rounded-3xl bg-slate-900 flex items-center justify-center mb-8 border border-slate-800/50 shadow-inner">
             <MessageSquare className="h-8 w-8 text-slate-600" />
          </div>
          <h3 className="text-xl font-bold text-white mb-2">{(filters.status || filters.priority) ? 'No matches found' : 'No tasks found'}</h3>
          <p className="text-slate-500 max-w-sm mx-auto mb-10 leading-relaxed text-sm px-4">
            {(filters.status || filters.priority) ? 'Try adjusting your active filters to see more results in this view.' : 'Adjust your filters or add a new task to get this project moving.'}
          </p>
          {(filters.status || filters.priority) ? (
            <Button onClick={() => setFilters({ status: '', priority: '' })} variant="secondary">
              Clear filters
            </Button>
          ) : (
            <Button onClick={() => setIsModalOpen(true)} variant="primary" leftIcon={<Plus className="h-4 w-4" />}>
              Create your first task
            </Button>
          )}
        </motion.div>
      ) : viewMode === 'list' ? (
        <div className="space-y-4">
          <AnimatePresence mode='popLayout'>
            {tasks.map((task) => (
              <motion.div
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                key={task.id}
                className="group relative flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6 rounded-[1.8rem] border border-slate-800/60 bg-slate-900/30 p-5 sm:p-6 transition-all hover:bg-slate-900/60 hover:border-slate-700 shadow-sm hover:shadow-md"
              >
                <div className="flex shrink-0 items-center justify-center">
                  <button 
                    onClick={() => handleStatusUpdate(task.id, task.status === 'done' ? 'todo' : 'done')}
                    className="transition-all active:scale-[0.85] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-full"
                    aria-label={`Mark task as ${task.status === 'done' ? 'todo' : 'done'}`}
                  >
                    {task.status === 'done' ? (
                      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 shadow-lg shadow-emerald-500/20">
                        <CheckCircle2 className="h-4 w-4 text-white" />
                      </div>
                    ) : task.status === 'in_progress' ? (
                      <div className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-amber-500/80 bg-amber-500/10">
                        <div className="h-2 w-2 rounded-full bg-amber-500 animate-pulse"></div>
                      </div>
                    ) : (
                      <div className="h-7 w-7 rounded-full border-2 border-slate-700 bg-slate-900/50 hover:border-slate-500 transition-colors"></div>
                    )}
                  </button>
                </div>

                <div className="flex-grow min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-3">
                    <h3 className={`text-base sm:text-lg font-bold transition-all ${task.status === 'done' ? 'text-slate-500 line-through' : 'text-slate-100'}`}>
                      {task.title}
                    </h3>
                    <div className={`rounded-md px-2 py-0.5 text-[9px] font-black uppercase tracking-widest border ${getPriorityStyles(task.priority)}`}>
                      {task.priority}
                    </div>
                  </div>
                  {task.description && (
                    <p className={`text-sm leading-relaxed line-clamp-1 pr-10 transition-all ${task.status === 'done' ? 'text-slate-600' : 'text-slate-400'}`}>
                      {task.description}
                    </p>
                  )}
                  
                  <div className="flex items-center gap-6 pt-1">
                     {task.assignee_name && (
                       <div className="flex items-center gap-2">
                          <div className={`h-6 w-6 rounded-full flex items-center justify-center text-[10px] font-bold text-white border border-black/20 shadow-sm ${getAvatarColor(task.assignee_name)}`}>
                            {task.assignee_name.charAt(0).toUpperCase()}
                          </div>
                          <span className={`text-xs font-medium ${task.status === 'done' ? 'text-slate-600' : 'text-slate-500'}`}>{task.assignee_name}</span>
                       </div>
                     )}
                     <div className={`flex items-center gap-2 text-xs font-semibold ${task.status === 'done' ? 'text-slate-600' : 'text-slate-600'}`}>
                        <Calendar className="h-3 w-3 opacity-70" />
                        <span>Updated {new Date(task.updated_at).toLocaleDateString()}</span>
                     </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 sm:opacity-0 group-hover:opacity-100 transition-all pt-4 sm:pt-0 border-t border-slate-800 sm:border-0 mt-2 sm:mt-0">
                  <button
                    onClick={() => handleEdit(task)}
                    className="flex-1 sm:flex-none flex justify-center rounded-xl bg-slate-800/80 p-2.5 text-slate-400 hover:text-white hover:bg-slate-700 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
                    aria-label="Edit task"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(task.id)}
                    className="flex-1 sm:flex-none flex justify-center rounded-xl bg-slate-800/80 p-2.5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                    aria-label="Delete task"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
          {(['todo', 'in_progress', 'done'] as TaskStatus[]).map((status) => (
            <div key={status} className="flex flex-col bg-slate-900/10 rounded-[2rem] p-2 sm:p-4 border border-slate-800/40">
              <div className="flex items-center justify-between mb-4 px-2">
                <div className="flex items-center gap-3">
                  <div className={`h-2 w-2 rounded-full ${status === 'todo' ? 'bg-slate-400' : status === 'in_progress' ? 'bg-amber-400' : 'bg-emerald-400'}`} />
                  <h3 className="text-xs font-black uppercase tracking-widest text-slate-400">
                    {status.replace('_', ' ')}
                  </h3>
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-800/80 text-[10px] font-bold text-slate-300">
                    {groupedTasks[status].length}
                  </span>
                </div>
              </div>
              
              <div className="space-y-3 flex-grow">
                <AnimatePresence mode="popLayout">
                  {groupedTasks[status].map((task) => (
                    <motion.div 
                      layout
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ duration: 0.2 }}
                      key={task.id}
                      onClick={() => handleEdit(task)}
                      className="group relative bg-slate-900/60 border border-slate-800/50 rounded-[1.6rem] p-5 hover:border-slate-700 hover:bg-slate-800/80 transition-all cursor-pointer shadow-sm hover:shadow-lg"
                    >
                      <div className={`inline-flex rounded-md border px-2 py-0.5 text-[9px] font-black uppercase tracking-widest mb-3 transition-colors ${getPriorityStyles(task.priority)}`}>
                        {task.priority}
                      </div>
                      <h4 className={`font-bold mb-2 leading-snug transition-colors ${task.status === 'done' ? 'text-slate-400 line-through decoration-slate-600' : 'text-slate-100 group-hover:text-blue-400'}`}>{task.title}</h4>
                      {task.description && (
                        <p className="text-xs text-slate-500 line-clamp-2 mb-4 leading-relaxed">{task.description}</p>
                      )}
                      
                      <div className="flex items-center justify-between pt-4 border-t border-slate-800/50">
                         <div className="flex items-center gap-2">
                           {task.assignee_id ? (
                              <div className={`h-6 w-6 rounded-full flex items-center justify-center text-[10px] font-bold text-white shadow-sm transition-transform group-hover:scale-110 ${task.assignee_name ? getAvatarColor(task.assignee_name) : 'bg-slate-700'}`}>
                                {task.assignee_name?.[0].toUpperCase()}
                              </div>
                           ) : (
                              <div className="h-6 w-6 rounded-full bg-slate-800/80 flex items-center justify-center text-slate-500 border border-slate-700/50 transition-colors group-hover:bg-slate-700">
                                 <UserIcon className="h-3 w-3" />
                              </div>
                           )}
                           <span className="text-[10px] font-bold text-slate-500 uppercase tracking-tighter">
                              {task.assignee_name?.split(' ')[0] || 'Unassigned'}
                           </span>
                         </div>
                         
                         <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                            <span className="text-[10px] font-bold text-slate-600 uppercase tracking-widest flex items-center gap-1">
                              <Edit3 className="h-3 w-3" /> Edit
                            </span>
                         </div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
                
                <button 
                  onClick={() => {
                    setEditingTask(null);
                    setFormData({ title: '', description: '', status: status, priority: 'medium', assignee_id: '' });
                    setFormErrors({});
                    setIsModalOpen(true);
                  }}
                  className="w-full py-4 mt-2 rounded-2xl border-2 border-dashed border-slate-800/50 bg-slate-900/20 text-slate-500 hover:text-slate-300 hover:border-slate-700 hover:bg-slate-800/50 transition-all flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-widest focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
                >
                  <Plus className="h-4 w-4" /> Add Task
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Task Modal Container */}
      <AnimatePresence>
        {isModalOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 overflow-y-auto"
          >
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ type: "spring", duration: 0.5, bounce: 0.3 }}
              className="w-full max-w-lg rounded-[2.5rem] border border-slate-800 bg-slate-900 p-8 sm:p-10 shadow-2xl relative my-auto"
            >
              <header className="mb-8 border-b border-slate-800 pb-6">
                <h2 className="text-2xl sm:text-3xl font-black text-white mb-2 tracking-tight">
                  {editingTask ? 'Edit Task' : 'New Task'}
                </h2>
                 <p className="text-slate-400 text-sm font-medium">Coordinate and define the next steps.</p>
              </header>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-5">
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 mb-2 block pl-1">Task Title <span className="text-rose-500">*</span></label>
                    <input
                      type="text"
                      autoFocus
                      className={`block w-full rounded-2xl border ${formErrors.title ? 'border-rose-500/50 bg-rose-500/5 focus:ring-rose-500/20' : 'border-slate-800 bg-slate-950/50 focus:border-blue-500/50 focus:ring-blue-500/10'} px-5 py-4 text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-4 transition-all`}
                      placeholder="e.g., Finalize API Specification"
                      value={formData.title}
                      onChange={(e) => {
                        setFormData({ ...formData, title: e.target.value });
                        if (formErrors.title) setFormErrors(prev => ({ ...prev, title: '' }));
                      }}
                    />
                    <AnimatePresence>
                      {formErrors.title && (
                        <motion.p initial={{ opacity: 0, h: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="text-rose-400 text-xs mt-2 pl-1 font-medium">{formErrors.title}</motion.p>
                      )}
                    </AnimatePresence>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 mb-2 block pl-1">Description</label>
                    <textarea
                      rows={3}
                      className="block w-full rounded-2xl border border-slate-800 bg-slate-950/50 px-5 py-4 text-slate-100 placeholder-slate-600 focus:border-blue-500/50 focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition-all resize-none"
                      placeholder="Provide context and requirements..."
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 sm:gap-6">
                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 mb-2 block pl-1">Status</label>
                      <select
                        className="block w-full rounded-2xl border border-slate-800 bg-slate-950/50 px-4 sm:px-5 py-4 text-sm sm:text-base text-slate-100 focus:border-blue-500/50 focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition-all cursor-pointer appearance-none"
                        value={formData.status}
                        onChange={(e) => setFormData({ ...formData, status: e.target.value as TaskStatus })}
                      >
                        <option value="todo">To Do</option>
                        <option value="in_progress">In Progress</option>
                        <option value="done">Done</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 mb-2 block pl-1">Priority</label>
                      <select
                        className="block w-full rounded-2xl border border-slate-800 bg-slate-950/50 px-4 sm:px-5 py-4 text-sm sm:text-base text-slate-100 focus:border-blue-500/50 focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition-all cursor-pointer appearance-none"
                        value={formData.priority}
                        onChange={(e) => setFormData({ ...formData, priority: e.target.value as TaskPriority })}
                      >
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 mb-2 block pl-1">Assign To</label>
                    <div className="relative">
                      <UserIcon className="absolute left-4 sm:left-5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 z-10 pointer-events-none" />
                      <select
                        className="block w-full rounded-2xl border border-slate-800 bg-slate-950/50 pl-10 sm:pl-12 pr-5 py-4 text-sm sm:text-base text-slate-100 focus:border-blue-500/50 focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition-all cursor-pointer appearance-none"
                        value={formData.assignee_id}
                        onChange={(e) => setFormData({ ...formData, assignee_id: e.target.value })}
                      >
                        <option value="">Unassigned</option>
                        {users.map(user => (
                          <option key={user.id} value={user.id}>{user.name} ({user.email})</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col-reverse sm:flex-row gap-3 sm:gap-4 pt-6 border-t border-slate-800">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setIsModalOpen(false)}
                    className="w-full sm:w-1/3 py-4"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    isLoading={isSubmitting}
                    className="w-full sm:w-2/3 py-4 bg-blue-600 hover:bg-blue-500 text-white shadow-xl shadow-blue-900/20"
                  >
                    {editingTask ? 'Save Changes' : 'Create Task'}
                  </Button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ProjectDetailPage;

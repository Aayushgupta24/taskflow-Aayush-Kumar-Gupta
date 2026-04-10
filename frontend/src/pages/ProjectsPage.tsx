import { useEffect, useState, useCallback, FormEvent } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client.js';
import { Project } from '../types/index.js';
import { Plus, Folder, Calendar, ChevronLeft, ChevronRight, Briefcase, ArrowRight } from 'lucide-react';
import { ProjectSkeleton } from '../components/Skeleton';
import { Button } from '../components/Button';
import toast from 'react-hot-toast';

const ProjectsPage = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pagination, setPagination] = useState({ page: 1, limit: 6, total: 0, pages: 0 });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newProject, setNewProject] = useState({ name: '', description: '' });

  const fetchProjects = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const response = await api.get(`/projects?page=${page}&limit=${pagination.limit}`);
      setProjects(response.data.data);
      setPagination(prev => ({ ...prev, ...response.data.pagination }));
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to fetch projects');
    } finally {
      setLoading(false);
    }
  }, [pagination.limit]);

  useEffect(() => {
    fetchProjects(pagination.page);
  }, [fetchProjects, pagination.page]);

  const handleCreateProject = async (e: FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await api.post('/projects', newProject);
      setIsModalOpen(false);
      setNewProject({ name: '', description: '' });
      fetchProjects(1); // Refresh to page 1
      toast.success('Project created successfully!');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to create project');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="px-4 py-12 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      <header className="flex flex-col sm:flex-row items-center justify-between mb-16 gap-6">
        <div className="text-center sm:text-left">
          <h1 className="text-4xl font-extrabold tracking-tight text-white mb-2">Projects</h1>
          <p className="text-slate-400 text-sm font-medium">Manage and organize your team's workspace.</p>
        </div>
        <Button
          onClick={() => setIsModalOpen(true)}
          leftIcon={<Plus className="h-5 w-5" />}
          size="lg"
          className="w-full sm:w-auto"
        >
          New Project
        </Button>
      </header>

      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <ProjectSkeleton key={i} />
          ))}
        </div>
      ) : projects.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[2.5rem] border border-slate-900 bg-slate-900/20 py-32 text-center backdrop-blur-sm">
          <div className="h-24 w-24 rounded-3xl bg-slate-900 flex items-center justify-center mb-8 border border-slate-800 shadow-2xl">
            <Briefcase className="h-10 w-10 text-slate-700" />
          </div>
          <h3 className="text-2xl font-bold text-white mb-3">No projects yet</h3>
          <p className="text-slate-400 max-w-sm mx-auto mb-10 leading-relaxed">
            Every great achievement starts with a single project. Create yours and begin tracking your team's progress today.
          </p>
          <Button
            onClick={() => setIsModalOpen(true)}
            leftIcon={<Plus className="h-5 w-5" />}
          >
            Create your first project
          </Button>
        </div>
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <Link
                key={project.id}
                to={`/projects/${project.id}`}
                className="group relative rounded-3xl border border-slate-900 bg-slate-900/40 p-1 transition-all hover:bg-slate-900/60"
              >
                <div className="p-7 flex flex-col h-full rounded-[2.4rem] bg-slate-950/20">
                  <div className="mb-8 flex items-center justify-between">
                    <div className="h-14 w-14 rounded-2xl bg-blue-600/10 flex items-center justify-center text-blue-500 group-hover:bg-blue-600 group-hover:text-white transition-all">
                      <Folder className="h-7 w-7" />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/80 border border-slate-800">
                      <Calendar className="h-3 w-3" />
                      {new Date(project.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                    </span>
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-3 group-hover:text-blue-400 transition-colors line-clamp-1">
                    {project.name}
                  </h3>
                  <p className="text-sm text-slate-500 flex-grow leading-relaxed line-clamp-2">
                    {project.description || 'No description provided for this workspace.'}
                  </p>
                  <div className="mt-8 space-y-4">
                    <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-widest">
                       <span className="text-slate-500">Progress</span>
                       <span className="text-blue-500">
                         {project.total_tasks > 0 ? Math.round((project.completed_tasks / project.total_tasks) * 100) : 0}%
                       </span>
                    </div>
                    <div className="h-2 w-full bg-slate-900 rounded-full overflow-hidden p-[2px] border border-slate-800/50">
                       <div 
                         className="h-full bg-gradient-to-r from-blue-600 to-indigo-500 rounded-full transition-all duration-1000"
                         style={{ width: `${project.total_tasks > 0 ? (project.completed_tasks / project.total_tasks) * 100 : 0}%` }}
                       />
                    </div>
                    <div className="flex items-center gap-4 pt-2">
                       <div className="flex flex-col">
                          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-tighter">Done</span>
                          <span className="text-sm font-black text-white">{project.completed_tasks}</span>
                       </div>
                       <div className="h-6 w-[1px] bg-slate-900 mx-1"></div>
                       <div className="flex flex-col">
                          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-tighter">Active</span>
                          <span className="text-sm font-black text-white">{project.active_tasks}</span>
                       </div>
                       <div className="h-6 w-[1px] bg-slate-900 mx-1"></div>
                       <div className="flex flex-col">
                          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-tighter">Total</span>
                          <span className="text-sm font-black text-white">{project.total_tasks}</span>
                       </div>
                    </div>
                  </div>

                  <div className="mt-8 pt-6 border-t border-slate-900 flex items-center justify-between">
                     <span className="text-xs font-bold text-blue-500 uppercase tracking-widest">Tasks Overview</span>
                     <div className="h-8 w-8 rounded-full bg-slate-900 flex items-center justify-center text-slate-400 group-hover:translate-x-1 group-hover:text-blue-400 transition-all">
                        <ArrowRight className="h-4 w-4" />
                     </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div className="mt-16 flex items-center justify-center gap-4">
              <button
                disabled={pagination.page === 1}
                onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
                className="h-10 w-10 flex items-center justify-center rounded-xl border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-20 transition-all"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <div className="flex items-center gap-2">
                {[...Array(pagination.pages)].map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setPagination(prev => ({ ...prev, page: i + 1 }))}
                    className={`h-10 w-10 rounded-xl text-sm font-bold transition-all ${
                      pagination.page === i + 1 
                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' 
                        : 'text-slate-500 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
              <button
                disabled={pagination.page === pagination.pages}
                onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
                className="h-10 w-10 flex items-center justify-center rounded-xl border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-20 transition-all"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          )}
        </>
      )}

      {/* Create Project Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 backdrop-blur-md p-4 animate-in fade-in duration-300">
          <div className="w-full max-w-md rounded-[2rem] border border-slate-800 bg-slate-900 p-10 shadow-2xl animate-in zoom-in-95 duration-200">
            <h2 className="text-3xl font-extrabold text-white mb-2">New Project</h2>
            <p className="text-slate-400 text-sm mb-10">Set up a new space for your tasks.</p>
            
            <form onSubmit={handleCreateProject} className="space-y-8">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500 mb-3 block pl-1">Project Name</label>
                <input
                  type="text"
                  required
                  autoFocus
                  className="block w-full rounded-2xl border border-slate-800 bg-slate-950/50 px-5 py-4 text-slate-100 placeholder-slate-700 focus:border-blue-500/50 focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition-all"
                  placeholder="e.g., Q3 Marketing Strategy"
                  value={newProject.name}
                  onChange={(e) => setNewProject({ ...newProject, name: e.target.value })}
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500 mb-3 block pl-1">Description</label>
                <textarea
                  rows={4}
                  className="block w-full rounded-2xl border border-slate-800 bg-slate-950/50 px-5 py-4 text-slate-100 placeholder-slate-700 focus:border-blue-500/50 focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition-all resize-none"
                  placeholder="Outline the core goals and objectives..."
                  value={newProject.description}
                  onChange={(e) => setNewProject({ ...newProject, description: e.target.value })}
                />
              </div>
              <div className="flex gap-4 mt-6">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-4"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  isLoading={isSubmitting}
                  className="flex-1 py-4"
                >
                  Create Project
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectsPage;

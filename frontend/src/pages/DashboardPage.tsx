import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, create_project, create_task, list_projects, list_team_members } from '../api-client';
import type { DashboardStats, ProjectCreate, TaskCreate, Project, TeamMember } from '../types';
import { PROJECT_STATUS_OPTIONS, TASK_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [projectForm, setProjectForm] = useState<ProjectCreate>({ name: '', description: '', status: 'active', color: '#3B82F6' });
  const [taskForm, setTaskForm] = useState<TaskCreate>({ title: '', description: '', project_id: '', status: 'todo', priority: 'medium', due_date: '', assignee_id: '' });
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_dashboard_stats();
        setStats(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  useEffect(() => {
    const loadOptions = async () => {
      try {
        const [pRes, mRes] = await Promise.all([list_projects({ page_size: 100 }), list_team_members({ page_size: 100 })]);
        setProjects(pRes.items);
        setMembers(mRes.items);
      } catch { /* ignore */ }
    };
    loadOptions();
  }, []);
  const handleCreateProject = async () => {
    if (!projectForm.name.trim()) return;
    setSubmitting(true);
    try {
      await create_project(projectForm);
      setToast('Project created!');
      setShowProjectModal(false);
      setProjectForm({ name: '', description: '', status: 'active', color: '#3B82F6' });
      const data = await get_dashboard_stats();
      setStats(data);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleCreateTask = async () => {
    if (!taskForm.title.trim() || !taskForm.project_id) return;
    setSubmitting(true);
    try {
      await create_task({ ...taskForm, assignee_id: taskForm.assignee_id || null, due_date: taskForm.due_date || null });
      setToast('Task created!');
      setShowTaskModal(false);
      setTaskForm({ title: '', description: '', project_id: '', status: 'todo', priority: 'medium', due_date: '', assignee_id: '' });
      const data = await get_dashboard_stats();
      setStats(data);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="empty-state"><div className="empty-state-title">Error</div><div className="empty-state-text">{error}</div></div>;
  if (!stats) return null;
  const today = new Date().toISOString().split('T')[0];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <div className="quick-actions">
          <button className="btn btn-primary" onClick={() => setShowProjectModal(true)}>+ New Project</button>
          <button className="btn btn-primary" onClick={() => setShowTaskModal(true)}>+ New Task</button>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/projects')}>
          <div className="stat-value">{stats.total_projects}</div>
          <div className="stat-label">Total Projects</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/projects?status=active')}>
          <div className="stat-value">{stats.active_projects}</div>
          <div className="stat-label">Active Projects</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-value">{stats.total_tasks}</div>
          <div className="stat-label">Total Tasks</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks?status=todo')}>
          <div className="stat-value">{stats.tasks_todo}</div>
          <div className="stat-label">To Do</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks?status=in_progress')}>
          <div className="stat-value">{stats.tasks_in_progress}</div>
          <div className="stat-label">In Progress</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks?status=in_review')}>
          <div className="stat-value">{stats.tasks_in_review}</div>
          <div className="stat-label">In Review</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks?status=done')}>
          <div className="stat-value">{stats.tasks_done}</div>
          <div className="stat-label">Done</div>
        </div>
        <div className="stat-card" onClick={() => navigate(`/tasks?status=todo&due_before=${today}`)}>
          <div className="stat-value" style={{ color: 'var(--red)' }}>{stats.overdue_tasks}</div>
          <div className="stat-label">Overdue</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/team')}>
          <div className="stat-value">{stats.total_team_members}</div>
          <div className="stat-label">Team Members</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/team?is_active=true')}>
          <div className="stat-value">{stats.active_team_members}</div>
          <div className="stat-label">Active Members</div>
        </div>
      </div>
      {showProjectModal && (
        <div className="modal-overlay" onClick={() => setShowProjectModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">New Project</h2>
              <button className="modal-close" onClick={() => setShowProjectModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input className="form-input" value={projectForm.name} onChange={e => setProjectForm({ ...projectForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={projectForm.description || ''} onChange={e => setProjectForm({ ...projectForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={projectForm.status} onChange={e => setProjectForm({ ...projectForm, status: e.target.value as typeof projectForm.status })}>
                  {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Color</label>
                <input type="color" className="form-input" style={{ height: 40 }} value={projectForm.color} onChange={e => setProjectForm({ ...projectForm, color: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowProjectModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateProject} disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showTaskModal && (
        <div className="modal-overlay" onClick={() => setShowTaskModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">New Task</h2>
              <button className="modal-close" onClick={() => setShowTaskModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title *</label>
                <input className="form-input" value={taskForm.title} onChange={e => setTaskForm({ ...taskForm, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Project *</label>
                <select className="form-select" value={taskForm.project_id} onChange={e => setTaskForm({ ...taskForm, project_id: e.target.value })}>
                  <option value="">Select project</option>
                  {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={taskForm.description || ''} onChange={e => setTaskForm({ ...taskForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <select className="form-select" value={taskForm.assignee_id || ''} onChange={e => setTaskForm({ ...taskForm, assignee_id: e.target.value })}>
                  <option value="">Unassigned</option>
                  {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={taskForm.status} onChange={e => setTaskForm({ ...taskForm, status: e.target.value as typeof taskForm.status })}>
                  {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={taskForm.priority} onChange={e => setTaskForm({ ...taskForm, priority: e.target.value as typeof taskForm.priority })}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="form-input" value={taskForm.due_date || ''} onChange={e => setTaskForm({ ...taskForm, due_date: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowTaskModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateTask} disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
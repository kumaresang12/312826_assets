import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, create_project, create_task, list_projects, list_team_members } from '../api-client';
import type { DashboardStats, ProjectCreate, TaskCreate, ProjectResponse, TeamMemberResponse } from '../types';
import { PROJECT_STATUS_OPTIONS, TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [projectForm, setProjectForm] = useState<ProjectCreate>({ name: '', description: '', status: 'active', due_date: null });
  const [taskForm, setTaskForm] = useState<TaskCreate>({ title: '', description: '', project_id: '', assignee_id: null, status: 'todo', priority: 'medium', due_date: null });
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

  const openTaskModal = async () => {
    try {
      const [p, t] = await Promise.all([list_projects({ page_size: 100 }), list_team_members({ page_size: 100 })]);
      setProjects(p.items);
      setTeamMembers(t.items);
      setTaskForm({ title: '', description: '', project_id: p.items[0]?.id || '', assignee_id: null, status: 'todo', priority: 'medium', due_date: null });
      setShowTaskModal(true);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await create_project(projectForm);
      setShowProjectModal(false);
      setToast('Project created!');
      navigate('/projects');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await create_task(taskForm);
      setShowTaskModal(false);
      setToast('Task created!');
      navigate('/tasks');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/projects')}>
          <div className="stat-label">Total Projects</div>
          <div className="stat-value">{stats.total_projects}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/projects?status=active')}>
          <div className="stat-label">Active Projects</div>
          <div className="stat-value">{stats.active_projects}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Total Tasks</div>
          <div className="stat-value">{stats.total_tasks}</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Overdue Tasks</div>
          <div className="stat-value">{stats.overdue_tasks}</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="card">
          <div className="card-header">Tasks by Status</div>
          <div className="card-body">
            <div><span className="pill pill-todo">Todo</span> {stats.tasks_by_status.todo}</div>
            <div><span className="pill pill-in_progress">In Progress</span> {stats.tasks_by_status.in_progress}</div>
            <div><span className="pill pill-review">Review</span> {stats.tasks_by_status.review}</div>
            <div><span className="pill pill-done">Done</span> {stats.tasks_by_status.done}</div>
          </div>
        </div>
        <div className="card">
          <div className="card-header">Tasks by Priority</div>
          <div className="card-body">
            <div><span className="pill pill-low">Low</span> {stats.tasks_by_priority.low}</div>
            <div><span className="pill pill-medium">Medium</span> {stats.tasks_by_priority.medium}</div>
            <div><span className="pill pill-high">High</span> {stats.tasks_by_priority.high}</div>
            <div><span className="pill pill-urgent">Urgent</span> {stats.tasks_by_priority.urgent}</div>
          </div>
        </div>
        <div className="card">
          <div className="card-header">Team</div>
          <div className="card-body">
            <div className="stat-value">{stats.total_team_members}</div>
            <div className="stat-label">Team Members</div>
          </div>
        </div>
      </div>
      <div className="quick-actions">
        <button className="btn btn-primary" onClick={() => { setProjectForm({ name: '', description: '', status: 'active', due_date: null }); setShowProjectModal(true); }}>+ New Project</button>
        <button className="btn btn-primary" onClick={openTaskModal}>+ New Task</button>
      </div>
      {showProjectModal && (
        <div className="modal-overlay" onClick={() => setShowProjectModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Create Project</span>
              <button className="modal-close" onClick={() => setShowProjectModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleCreateProject}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input className="form-input" value={projectForm.name} onChange={(e) => setProjectForm({ ...projectForm, name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={projectForm.description || ''} onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={projectForm.status} onChange={(e) => setProjectForm({ ...projectForm, status: e.target.value as ProjectCreate['status'] })}>
                    {PROJECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input type="date" className="form-input" value={projectForm.due_date || ''} onChange={(e) => setProjectForm({ ...projectForm, due_date: e.target.value || null })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowProjectModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showTaskModal && (
        <div className="modal-overlay" onClick={() => setShowTaskModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Create Task</span>
              <button className="modal-close" onClick={() => setShowTaskModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleCreateTask}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title *</label>
                  <input className="form-input" value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={taskForm.description || ''} onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Project *</label>
                  <select className="form-select" value={taskForm.project_id} onChange={(e) => setTaskForm({ ...taskForm, project_id: e.target.value })} required>
                    {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <select className="form-select" value={taskForm.assignee_id || ''} onChange={(e) => setTaskForm({ ...taskForm, assignee_id: e.target.value || null })}>
                    <option value="">Unassigned</option>
                    {teamMembers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={taskForm.status} onChange={(e) => setTaskForm({ ...taskForm, status: e.target.value as TaskCreate['status'] })}>
                    {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-select" value={taskForm.priority} onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value as TaskCreate['priority'] })}>
                    {TASK_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input type="date" className="form-input" value={taskForm.due_date || ''} onChange={(e) => setTaskForm({ ...taskForm, due_date: e.target.value || null })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowTaskModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
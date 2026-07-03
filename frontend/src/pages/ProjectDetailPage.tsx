import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_project, update_project, delete_project, list_tasks, create_task, list_team_members } from '../api-client';
import type { ProjectResponse, ProjectUpdate, TaskResponse, TaskCreate, TeamMemberResponse } from '../types';
import { PROJECT_STATUS_OPTIONS, TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<ProjectResponse | null>(null);
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [form, setForm] = useState<ProjectUpdate>({});
  const [taskForm, setTaskForm] = useState<TaskCreate>({ title: '', description: '', project_id: '', status: 'todo', priority: 'medium', due_date: null, assignee_id: null });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [p, t, m] = await Promise.all([get_project(id), list_tasks({ project_id: id, page_size: 100 }), list_team_members({ page_size: 100 })]);
      setProject(p);
      setTasks(t.items);
      setTeamMembers(m.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [id]);

  const openEdit = () => {
    if (!project) return;
    setForm({ name: project.name, description: project.description || '', status: project.status, due_date: project.due_date });
    setShowEditModal(true);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_project(id, form);
      setProject(updated);
      setShowEditModal(false);
      setToast('Project updated!');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!id || !project) return;
    if (!window.confirm(`Delete project "${project.name}"?`)) return;
    try {
      await delete_project(id);
      setToast('Project deleted!');
      navigate('/projects');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openTaskModal = () => {
    if (!id) return;
    setTaskForm({ title: '', description: '', project_id: id, status: 'todo', priority: 'medium', due_date: null, assignee_id: null });
    setShowTaskModal(true);
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const newTask = await create_task(taskForm);
      setTasks((prev) => [...prev, newTask]);
      setShowTaskModal(false);
      setToast('Task created!');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const taskColumns: Column<TaskResponse>[] = [
    { key: 'task_number', header: '#' },
    { key: 'title', header: 'Title' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'assignee_name', header: 'Assignee', render: (v) => v ? String(v) : '—' },
  ];

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!project) return <div className="empty-state"><p>Project not found</p></div>;

  return (
    <div>
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{project.name}</h1>
          <span className={`pill pill-${project.status}`}>{project.status}</span>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate('/projects')}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Description</div>
              <div className="detail-value">{project.description || '—'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Due Date</div>
              <div className="detail-value">{project.due_date || '—'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Task Count</div>
              <div className="detail-value">{project.task_count}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created</div>
              <div className="detail-value">{new Date(project.created_at).toLocaleString()}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Updated</div>
              <div className="detail-value">{new Date(project.updated_at).toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>
      <div className="page-header" style={{ marginTop: '2rem' }}>
        <h2 className="section-title" style={{ margin: 0 }}>Tasks</h2>
        <button className="btn btn-primary" onClick={openTaskModal}>+ Add Task</button>
      </div>
      <div className="card">
        <DataTable<TaskResponse> data={tasks} columns={taskColumns} onRowClick={(row) => navigate(`/tasks/${row.id}`)} />
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Project</span>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleUpdate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input className="form-input" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || ''} onChange={(e) => setForm({ ...form, status: e.target.value as ProjectUpdate['status'] })}>
                    {PROJECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input type="date" className="form-input" value={form.due_date || ''} onChange={(e) => setForm({ ...form, due_date: e.target.value || null })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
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
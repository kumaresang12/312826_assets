import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_project, update_project, get_tasks } from '../api-client';
import type { ProjectResponse, ProjectUpdate, TaskResponse } from '../types';
import { PROJECT_STATUS_OPTIONS } from '../types';
export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<ProjectResponse | null>(null);
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ProjectUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const [p, t] = await Promise.all([get_project(id), get_tasks({ project_id: id, page_size: 50 })]);
        setProject(p);
        setTasks(t.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const openEdit = () => {
    if (!project) return;
    setForm({ name: project.name, description: project.description || '', status: project.status, due_date: project.due_date });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_project(id, form);
      setProject(updated);
      setToast('Project updated');
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="empty-state">{error}</div>;
  if (!project) return <div className="empty-state">Project not found</div>;
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{project.name}</h1>
          <span className={`pill pill-${project.status}`}>{project.status.replace('_', ' ')}</span>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
        <div className="detail-grid">
          <div className="detail-field">
            <div className="detail-label">Description</div>
            <div className="detail-value">{project.description || '-'}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Due Date</div>
            <div className="detail-value">{project.due_date ? new Date(project.due_date).toLocaleDateString() : '-'}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Total Tasks</div>
            <div className="detail-value">{project.task_count}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(project.created_at).toLocaleDateString()}</div>
          </div>
        </div>
      </div>
      <div className="detail-section">
        <h2 className="detail-section-title">Tasks ({tasks.length})</h2>
        <div className="card">
          {tasks.length === 0 ? (
            <div className="empty-state">No tasks in this project</div>
          ) : (
            tasks.map((task) => (
              <div key={task.id} className="recent-task-item" onClick={() => navigate(`/tasks/${task.id}`)}>
                <div className="task-info">
                  <div className="task-title">{task.title}</div>
                  <div className="task-meta">{task.task_number} • {task.assignee_name || 'Unassigned'}</div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <span className={`pill pill-${task.status}`}>{task.status.replace('_', ' ')}</span>
                  <span className={`pill pill-${task.priority}`}>{task.priority}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Project</h2>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Name *</label>
              <input className="form-input" value={form.name || ''} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-select" value={form.status || ''} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as ProjectUpdate['status'] }))}>
                {PROJECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Due Date</label>
              <input className="form-input" type="date" value={form.due_date || ''} onChange={(e) => setForm((f) => ({ ...f, due_date: e.target.value || null }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}
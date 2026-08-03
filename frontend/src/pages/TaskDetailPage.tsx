import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_task, update_task, list_team_members } from '../api-client';
import type { TaskResponse, TaskUpdate, TeamMemberResponse } from '../types';
import { TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS, TASK_PHASE_OPTIONS } from '../types';

export default function TaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [task, setTask] = useState<TaskResponse | null>(null);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<TaskUpdate>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_task(id);
        setTask(data);
        const tm = await list_team_members({ is_active: true, page_size: 100 });
        setTeamMembers(tm.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const openEdit = () => {
    if (!task) return;
    setForm({
      title: task.title,
      description: task.description || undefined,
      phase: task.phase,
      priority: task.priority,
      status: task.status,
      assignee_id: task.assignee_id,
      due_date: task.due_date,
      estimated_hours: task.estimated_hours,
      actual_hours: task.actual_hours,
      component_name: task.component_name,
    });
    setModalOpen(true);
  };

  const handleUpdate = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_task(id, form);
      setTask(updated);
      setToast('Task updated');
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="loading">Loading task...</div>;
  if (error) return <div className="empty-state"><div className="empty-state-title">Error</div><p>{error}</p></div>;
  if (!task) return null;

  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <div className="detail-title">{task.task_number}: {task.title}</div>
          <div className="detail-meta">
            <span className={`pill pill-priority-${task.priority}`}>{task.priority}</span>
            <span className={`pill pill-status-${task.status}`}>{task.status.replace('_', ' ')}</span>
            {task.is_overdue && <span className="pill" style={{ background: '#fee2e2', color: '#b91c1c' }}>Overdue</span>}
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1rem' }}>
        <h3 style={{ marginBottom: '1rem' }}>Description</h3>
        <p>{task.description || 'No description provided.'}</p>
      </div>
      <div className="detail-grid">
        <div className="detail-item">
          <div className="detail-label">Phase</div>
          <div className="detail-value">{task.phase.replace('_', ' ')}</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Assignee</div>
          <div className="detail-value">{task.assignee_name || 'Unassigned'}</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Due Date</div>
          <div className="detail-value">{task.due_date ? new Date(task.due_date).toLocaleDateString() : '-'}</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Component</div>
          <div className="detail-value">{task.component_name || '-'}</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Estimated Hours</div>
          <div className="detail-value">{task.estimated_hours ?? '-'}</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Actual Hours</div>
          <div className="detail-value">{task.actual_hours ?? '-'}</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Created</div>
          <div className="detail-value">{new Date(task.created_at).toLocaleString()}</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Updated</div>
          <div className="detail-value">{new Date(task.updated_at).toLocaleString()}</div>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Task</h2>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-input" value={form.title || ''} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Phase</label>
                <select className="form-select" value={form.phase || ''} onChange={(e) => setForm({ ...form, phase: e.target.value as TaskUpdate['phase'] })}>
                  {TASK_PHASE_OPTIONS.map((p) => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={form.priority || ''} onChange={(e) => setForm({ ...form, priority: e.target.value as TaskUpdate['priority'] })}>
                  {TASK_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || ''} onChange={(e) => setForm({ ...form, status: e.target.value as TaskUpdate['status'] })}>
                  {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <select className="form-select" value={form.assignee_id || ''} onChange={(e) => setForm({ ...form, assignee_id: e.target.value || null })}>
                  <option value="">Unassigned</option>
                  {teamMembers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="form-input" value={form.due_date || ''} onChange={(e) => setForm({ ...form, due_date: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input type="number" className="form-input" min="0" step="0.5" value={form.estimated_hours ?? ''} onChange={(e) => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Actual Hours</label>
                <input type="number" className="form-input" min="0" step="0.5" value={form.actual_hours ?? ''} onChange={(e) => setForm({ ...form, actual_hours: e.target.value ? Number(e.target.value) : null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Component Name</label>
                <input className="form-input" value={form.component_name || ''} onChange={(e) => setForm({ ...form, component_name: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting || !form.title} onClick={handleUpdate}>
                {submitting ? 'Saving...' : 'Update'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
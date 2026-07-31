import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_migration_task, update_migration_task, list_team_members, list_components } from '../api-client';
import type { MigrationTask, MigrationTaskUpdate, TeamMember, Component, TaskStatus, Priority } from '../types';
import { TASK_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';

export default function TaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<MigrationTask | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [components, setComponents] = useState<Component[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<MigrationTaskUpdate>({});

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_migration_task(id);
        setItem(data);
        const [teamRes, compRes] = await Promise.all([
          list_team_members({ page_size: 100 }),
          list_components({ page_size: 100 })
        ]);
        setTeamMembers(teamRes.items);
        setComponents(compRes.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const openEdit = () => {
    if (!item) return;
    setForm({
      title: item.title, description: item.description, component_id: item.component_id,
      status: item.status, priority: item.priority, assigned_to: item.assigned_to,
      due_date: item.due_date, estimated_hours: item.estimated_hours, actual_hours: item.actual_hours
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!id) return;
    try {
      const updated = await update_migration_task(id, form);
      setItem(updated);
      setModalOpen(false);
      setToast('Task updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!item) return null;

  return (
    <div className="detail-page">
      <div className="detail-header">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
        <button className="btn btn-primary" onClick={openEdit}>Edit</button>
      </div>
      <div className="card">
        <h2 style={{ marginBottom: '8px' }}>{item.title}</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '24px' }}>{item.task_number}</p>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value">{item.status.replace('_', ' ')}</div></div>
          <div className="detail-item"><div className="detail-label">Priority</div><div className="detail-value">{item.priority}</div></div>
          <div className="detail-item"><div className="detail-label">Component</div><div className="detail-value">{item.component_name || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Assigned To</div><div className="detail-value">{item.assigned_to_name || '-'}</div></div>
          <div className="detail-item">
            <div className="detail-label">Due Date</div>
            <div className="detail-value">
              {item.due_date || '-'}
              {item.is_overdue && <span className="overdue-badge">Overdue</span>}
            </div>
          </div>
          <div className="detail-item"><div className="detail-label">Estimated Hours</div><div className="detail-value">{item.estimated_hours ?? '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Actual Hours</div><div className="detail-value">{item.actual_hours ?? '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(item.created_at).toLocaleDateString()}</div></div>
        </div>
        {item.description && <div style={{ marginTop: '20px' }}><div className="detail-label">Description</div><p>{item.description}</p></div>}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Edit Task</h3>
              <button className="btn-icon" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title</label>
                <input className="form-input" value={form.title || ''} onChange={e => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Component</label>
                <select className="form-select" value={form.component_id || ''} onChange={e => setForm({ ...form, component_id: e.target.value || null })}>
                  <option value="">None</option>
                  {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || ''} onChange={e => setForm({ ...form, status: e.target.value as TaskStatus })}>
                  {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={form.priority || ''} onChange={e => setForm({ ...form, priority: e.target.value as Priority })}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <select className="form-select" value={form.assigned_to || ''} onChange={e => setForm({ ...form, assigned_to: e.target.value || null })}>
                  <option value="">Unassigned</option>
                  {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input className="form-input" type="date" value={form.due_date || ''} onChange={e => setForm({ ...form, due_date: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input className="form-input" type="number" value={form.estimated_hours ?? ''} onChange={e => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Actual Hours</label>
                <input className="form-input" type="number" value={form.actual_hours ?? ''} onChange={e => setForm({ ...form, actual_hours: e.target.value ? Number(e.target.value) : null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_migration_task, update_migration_task, delete_migration_task, list_team_members } from '../api-client';
import type { MigrationTaskResponse, MigrationTaskUpdate, TeamMemberResponse } from '../types';
import { TASK_STATUS_OPTIONS, PHASE_OPTIONS, PRIORITY_OPTIONS } from '../types';
const statusColors: Record<string, string> = { not_started: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow', completed: 'pill-green', blocked: 'pill-red' };
const priorityColors: Record<string, string> = { critical: 'pill-red', high: 'pill-orange', medium: 'pill-yellow', low: 'pill-gray' };
const phaseColors: Record<string, string> = { phase_1: 'pill-blue', phase_2: 'pill-purple', phase_3: 'pill-teal', phase_4: 'pill-green' };
export default function TaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [task, setTask] = useState<MigrationTaskResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<MigrationTaskUpdate>({});
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const loadTask = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_migration_task(id);
      setTask(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadTeamMembers = async () => {
    try {
      const data = await list_team_members({ page_size: 100 });
      setTeamMembers(data.items);
    } catch {}
  };
  useEffect(() => { loadTask(); loadTeamMembers(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openEditModal = () => {
    if (!task) return;
    setEditForm({
      name: task.name,
      description: task.description,
      component_name: task.component_name,
      phase: task.phase,
      priority: task.priority,
      status: task.status,
      estimated_hours: task.estimated_hours,
      actual_hours: task.actual_hours,
      due_date: task.due_date,
      assignee_id: task.assignee_id,
    });
    setShowEditModal(true);
  };
  const handleEdit = async () => {
    if (!id) return;
    try {
      await update_migration_task(id, editForm);
      setShowEditModal(false);
      setToast('Task updated successfully');
      loadTask();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async () => {
    if (!task || !window.confirm(`Delete task "${task.name}"?`)) return;
    try {
      await delete_migration_task(task.id);
      navigate('/tasks');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  if (loading) return <div className="loading">Loading task...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!task) return <div className="error">Task not found</div>;
  return (
    <div>
      <div className="page-header">
        <div>
          <button className="btn btn-secondary" onClick={() => navigate(-1)} style={{ marginBottom: '0.5rem' }}>← Back</button>
          <h1 className="page-title">{task.task_number}: {task.name}</h1>
        </div>
        <div className="actions">
          <button className="btn btn-primary" onClick={openEditModal}>✏️ Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>🗑️ Delete</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div>
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value"><span className={`pill ${statusColors[task.status]}`}>{task.status.replace('_', ' ')}</span></div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Phase</div>
              <div className="detail-value"><span className={`pill ${phaseColors[task.phase]}`}>{task.phase.replace('_', ' ')}</span></div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Priority</div>
              <div className="detail-value"><span className={`pill ${priorityColors[task.priority]}`}>{task.priority}</span></div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Component</div>
              <div className="detail-value">{task.component_name}</div>
            </div>
          </div>
          <div>
            <div className="detail-item">
              <div className="detail-label">Assignee</div>
              <div className="detail-value">{task.assignee_name || <span style={{ color: 'var(--text-muted)' }}>Unassigned</span>}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Due Date</div>
              <div className="detail-value">{task.due_date ? new Date(task.due_date).toLocaleDateString() : '-'} {task.is_overdue && <span className="pill pill-red">Overdue</span>}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Estimated Hours</div>
              <div className="detail-value">{task.estimated_hours ?? '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Actual Hours</div>
              <div className="detail-value">{task.actual_hours ?? '-'}</div>
            </div>
          </div>
        </div>
        {task.description && (
          <div className="detail-item" style={{ marginTop: '1.5rem' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value">{task.description}</div>
          </div>
        )}
        <div style={{ marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid var(--border)', display: 'flex', gap: '2rem', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
          <span>Created: {new Date(task.created_at).toLocaleString()}</span>
          <span>Updated: {new Date(task.updated_at).toLocaleString()}</span>
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Task</span>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Name</label>
                <input value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Component Name</label>
                <input value={editForm.component_name || ''} onChange={e => setEditForm(f => ({ ...f, component_name: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Phase</label>
                  <select value={editForm.phase || ''} onChange={e => setEditForm(f => ({ ...f, phase: e.target.value as MigrationTaskUpdate['phase'] }))}>
                    {PHASE_OPTIONS.map(p => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Priority</label>
                  <select value={editForm.priority || ''} onChange={e => setEditForm(f => ({ ...f, priority: e.target.value as MigrationTaskUpdate['priority'] }))}>
                    {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Status</label>
                  <select value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as MigrationTaskUpdate['status'] }))}>
                    {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Assignee</label>
                  <select value={editForm.assignee_id || ''} onChange={e => setEditForm(f => ({ ...f, assignee_id: e.target.value || null }))}>
                    <option value="">Unassigned</option>
                    {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Estimated Hours</label>
                  <input type="number" min="0" step="0.5" value={editForm.estimated_hours ?? ''} onChange={e => setEditForm(f => ({ ...f, estimated_hours: e.target.value ? Number(e.target.value) : null }))} />
                </div>
                <div className="form-group">
                  <label>Actual Hours</label>
                  <input type="number" min="0" step="0.5" value={editForm.actual_hours ?? ''} onChange={e => setEditForm(f => ({ ...f, actual_hours: e.target.value ? Number(e.target.value) : null }))} />
                </div>
              </div>
              <div className="form-group">
                <label>Due Date</label>
                <input type="date" value={editForm.due_date || ''} onChange={e => setEditForm(f => ({ ...f, due_date: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
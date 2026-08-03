import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_migration_task, update_migration_task, list_team_members } from '../api-client';
import type { MigrationTaskResponse, MigrationTaskUpdate, TeamMemberResponse, Phase, TaskStatus, Priority } from '../types';
import { PHASE_OPTIONS, TASK_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
const statusColors: Record<TaskStatus, string> = { not_started: 'pill-gray', in_progress: 'pill-blue', blocked: 'pill-red', completed: 'pill-green' };
const priorityColors: Record<Priority, string> = { p0: 'pill-red', p1: 'pill-orange', p2: 'pill-yellow', p3: 'pill-gray' };
const phaseColors: Record<Phase, string> = { foundation: 'pill-purple', critical_path: 'pill-red', core_features: 'pill-blue', advanced_features: 'pill-teal', stabilization: 'pill-green' };
export default function TaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [task, setTask] = useState<MigrationTaskResponse | null>(null);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState<MigrationTaskUpdate>({});
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [taskData, teamData] = await Promise.all([
          get_migration_task(id),
          list_team_members({ page_size: 100 })
        ]);
        setTask(taskData);
        setTeamMembers(teamData.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const openEditModal = () => {
    if (!task) return;
    setForm({
      title: task.title,
      component_name: task.component_name,
      phase: task.phase,
      status: task.status,
      priority: task.priority,
      description: task.description || '',
      assignee_id: task.assignee_id,
      estimated_hours: task.estimated_hours || undefined,
      actual_hours: task.actual_hours || undefined,
      due_date: task.due_date,
      blockers: task.blockers
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    if (!id) return;
    try {
      const updated = await update_migration_task(id, form);
      setTask(updated);
      setShowModal(false);
      setToast('Task updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  if (loading) return <div className="loading">Loading task...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!task) return null;
  return (
    <div>
      <div className="page-header">
        <div>
          <button className="btn btn-secondary" onClick={() => navigate(-1)} style={{ marginRight: '1rem' }}>← Back</button>
          <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>{task.task_number}</span>
        </div>
        <button className="btn btn-primary" onClick={openEditModal}>Edit Task</button>
      </div>
      <div className="card" style={{ marginBottom: '1rem' }}>
        <h2 style={{ marginBottom: '1rem' }}>{task.title}</h2>
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
          <span className={`pill ${phaseColors[task.phase]}`}>{task.phase.replace(/_/g, ' ')}</span>
          <span className={`pill ${statusColors[task.status]}`}>{task.status.replace(/_/g, ' ')}</span>
          <span className={`pill ${priorityColors[task.priority]}`}>{task.priority.toUpperCase()}</span>
          {task.is_overdue && <span className="pill pill-red">Overdue</span>}
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Component</div>
            <div className="detail-value">{task.component_name}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Assignee</div>
            <div className="detail-value">{task.assignee_name || 'Unassigned'}</div>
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
            <div className="detail-label">Due Date</div>
            <div className="detail-value">{task.due_date ? new Date(task.due_date).toLocaleDateString() : '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(task.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item" style={{ gridColumn: 'span 2' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value">{task.description || 'No description'}</div>
          </div>
          <div className="detail-item" style={{ gridColumn: 'span 2' }}>
            <div className="detail-label">Blockers</div>
            <div className="detail-value">{task.blockers || 'None'}</div>
          </div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Task</h3>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title</label>
                <input className="form-input" value={form.title || ''} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Component Name</label>
                <input className="form-input" value={form.component_name || ''} onChange={e => setForm(f => ({ ...f, component_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Phase</label>
                <select className="form-select" value={form.phase || ''} onChange={e => setForm(f => ({ ...f, phase: e.target.value as Phase }))}>
                  {PHASE_OPTIONS.map(p => <option key={p} value={p}>{p.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || ''} onChange={e => setForm(f => ({ ...f, status: e.target.value as TaskStatus }))}>
                  {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={form.priority || ''} onChange={e => setForm(f => ({ ...f, priority: e.target.value as Priority }))}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p.toUpperCase()}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <select className="form-select" value={form.assignee_id || ''} onChange={e => setForm(f => ({ ...f, assignee_id: e.target.value || null }))}>
                  <option value="">Unassigned</option>
                  {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input type="number" className="form-input" value={form.estimated_hours || ''} onChange={e => setForm(f => ({ ...f, estimated_hours: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Actual Hours</label>
                <input type="number" className="form-input" value={form.actual_hours || ''} onChange={e => setForm(f => ({ ...f, actual_hours: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="form-input" value={form.due_date || ''} onChange={e => setForm(f => ({ ...f, due_date: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Blockers</label>
                <textarea className="form-textarea" value={form.blockers || ''} onChange={e => setForm(f => ({ ...f, blockers: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}
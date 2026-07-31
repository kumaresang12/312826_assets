import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_task, update_task, list_team_members } from '../api-client';
import type { TaskResponse, TaskUpdate, TaskStatus, TaskType, TeamMemberResponse } from '../types';
import { TASK_STATUS_OPTIONS, TASK_TYPE_OPTIONS } from '../types';
export default function TaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [task, setTask] = useState<TaskResponse | null>(null);
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<TaskUpdate>({});
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [taskData, membersData] = await Promise.all([get_task(id), list_team_members({ page_size: 100 })]);
      setTask(taskData);
      setMembers(membersData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, [id]);
  const openEdit = () => {
    if (!task) return;
    setEditForm({
      title: task.title,
      description: task.description || '',
      assignee_id: task.assignee_id,
      task_type: task.task_type,
      status: task.status,
      story_points: task.story_points,
      due_date: task.due_date,
    });
    setShowEdit(true);
  };
  const handleEdit = async () => {
    if (!id) return;
    try {
      await update_task(id, editForm);
      setShowEdit(false);
      setToast('Task updated successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="card" style={{ color: 'var(--error)' }}>Error: {error}</div>;
  if (!task) return null;
  const statusColors: Record<TaskStatus, string> = {
    todo: 'pill-gray', in_progress: 'pill-blue', review: 'pill-purple', done: 'pill-green', blocked: 'pill-red'
  };
  const typeColors: Record<TaskType, string> = {
    migration: 'pill-blue', testing: 'pill-purple', documentation: 'pill-teal', bug_fix: 'pill-red', optimization: 'pill-orange'
  };
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary" onClick={() => navigate(-1)} style={{ marginBottom: '0.5rem' }}>
            ← Back
          </button>
          <h1 className="detail-title">{task.task_number}: {task.title}</h1>
        </div>
        <button className="btn btn-primary" onClick={openEdit}>Edit Task</button>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value"><span className={`pill ${statusColors[task.status]}`}>{task.status.replace('_', ' ')}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Type</div>
            <div className="detail-value"><span className={`pill ${typeColors[task.task_type]}`}>{task.task_type.replace('_', ' ')}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Module</div>
            <div className="detail-value">{task.module_name}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Assignee</div>
            <div className="detail-value">{task.assignee_name || 'Unassigned'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Story Points</div>
            <div className="detail-value">{task.story_points}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Due Date</div>
            <div className="detail-value">
              {task.due_date ? (
                <span className={task.is_overdue ? 'overdue' : ''}>{task.due_date}{task.is_overdue && ' (Overdue)'}</span>
              ) : '-'}
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(task.created_at).toLocaleDateString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{new Date(task.updated_at).toLocaleDateString()}</div>
          </div>
          <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value">{task.description || 'No description'}</div>
          </div>
        </div>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Task</h2>
              <button className="btn btn-icon" onClick={() => setShowEdit(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title</label>
                <input className="form-input" value={editForm.title || ''} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <select className="form-select" value={editForm.assignee_id || ''} onChange={(e) => setEditForm({ ...editForm, assignee_id: e.target.value || null })}>
                  <option value="">Unassigned</option>
                  {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Type</label>
                <select className="form-select" value={editForm.task_type || ''} onChange={(e) => setEditForm({ ...editForm, task_type: e.target.value as TaskType })}>
                  {TASK_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as TaskStatus })}>
                  {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Story Points</label>
                <input type="number" className="form-input" min={1} max={21} value={editForm.story_points || ''} onChange={(e) => setEditForm({ ...editForm, story_points: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="form-input" value={editForm.due_date || ''} onChange={(e) => setEditForm({ ...editForm, due_date: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}
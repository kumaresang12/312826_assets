import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_project, update_project } from '../api-client';
import type { ProjectResponse, ProjectUpdate, ProjectStatus } from '../types';
import { PROJECT_STATUS_OPTIONS } from '../types';
const statusPillClass: Record<ProjectStatus, string> = {
  planning: 'pill-gray',
  in_progress: 'pill-blue',
  testing: 'pill-yellow',
  deployed: 'pill-purple',
  completed: 'pill-green',
};
export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<ProjectResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<ProjectUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_project(id);
        setItem(data);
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
    if (!item) return;
    setEditForm({
      name: item.name,
      description: item.description,
      repository_url: item.repository_url,
      due_date: item.due_date,
      assigned_to: item.assigned_to,
      status: item.status,
      completion_percentage: item.completion_percentage,
    });
    setShowEdit(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_project(id, editForm);
      setItem(updated);
      setShowEdit(false);
      setToast('Project updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  if (loading) return <div className="loading"><div className="spinner" />Loading...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!item) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{item.name}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Project Number</div>
            <div className="detail-value">{item.project_number}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value"><span className={`pill ${statusPillClass[item.status]}`}>{item.status.replace('_', ' ')}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Source Language</div>
            <div className="detail-value">{item.source_language}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Target Language</div>
            <div className="detail-value">{item.target_language}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Assigned To</div>
            <div className="detail-value">{item.assigned_to || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Due Date</div>
            <div className="detail-value">{item.due_date ? new Date(item.due_date).toLocaleDateString() : '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Progress</div>
            <div className="detail-value" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div className="progress-bar" style={{ width: 100 }}>
                <div className="progress-fill" style={{ width: `${item.completion_percentage}%` }} />
              </div>
              <span>{item.completion_percentage}%</span>
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Repository URL</div>
            <div className="detail-value">{item.repository_url || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(item.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{new Date(item.updated_at).toLocaleString()}</div>
          </div>
        </div>
        {item.description && (
          <div className="detail-item" style={{ padding: '1rem', borderTop: '1px solid var(--border)' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value">{item.description}</div>
          </div>
        )}
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Project</span>
              <button className="btn btn-icon" onClick={() => setShowEdit(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Repository URL</label>
                <input className="form-input" value={editForm.repository_url || ''} onChange={(e) => setEditForm({ ...editForm, repository_url: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="form-input" value={editForm.due_date || ''} onChange={(e) => setEditForm({ ...editForm, due_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <input className="form-input" value={editForm.assigned_to || ''} onChange={(e) => setEditForm({ ...editForm, assigned_to: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as ProjectStatus })}>
                  {PROJECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Completion %</label>
                <input type="number" min={0} max={100} className="form-input" value={editForm.completion_percentage ?? 0} onChange={(e) => setEditForm({ ...editForm, completion_percentage: Number(e.target.value) })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.toLowerCase().includes('error') ? 'error' : ''}`}>{toast}</div>}
    </div>
  );
}
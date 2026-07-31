import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_module, update_module, list_teams } from '../api-client';
import type { ModuleResponse, ModuleUpdate, TeamResponse, ModuleStatus } from '../types';
import { MODULE_STATUS_OPTIONS, WAVE_OPTIONS } from '../types';

export default function ModuleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [module, setModule] = useState<ModuleResponse | null>(null);
  const [teams, setTeams] = useState<TeamResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [editModal, setEditModal] = useState(false);
  const [editForm, setEditForm] = useState<ModuleUpdate>({});
  const [submitting, setSubmitting] = useState(false);

  const loadModule = async () => {
    if (!id) return;
    try {
      const data = await get_module(id);
      setModule(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadTeams = async () => {
    try {
      const data = await list_teams({ page_size: 100 });
      setTeams(data.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadModule();
    loadTeams();
  }, [id]);

  const openEdit = () => {
    if (!module) return;
    setEditForm({
      name: module.name,
      description: module.description || '',
      wave: module.wave,
      team_id: module.team_id,
      status: module.status,
      progress: module.progress,
      estimated_hours: module.estimated_hours || undefined,
      actual_hours: module.actual_hours || undefined,
      due_date: module.due_date || '',
      components_count: module.components_count,
    });
    setEditModal(true);
  };

  const handleEdit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_module(id, editForm);
      setModule(updated);
      setEditModal(false);
      setToast('Module updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusPillClass = (status: ModuleStatus) => {
    switch (status) {
      case 'not_started': return 'pill-gray';
      case 'in_progress': return 'pill-blue';
      case 'testing': return 'pill-yellow';
      case 'completed': return 'pill-green';
      case 'blocked': return 'pill-red';
      default: return 'pill-gray';
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!module) return <div className="error-message">Module not found</div>;

  return (
    <div>
      <a className="back-link" onClick={() => navigate('/modules')} style={{ cursor: 'pointer' }}>← Back to Modules</a>
      <div className="page-header">
        <h1 className="page-title">{module.name}</h1>
        <button className="btn btn-primary" onClick={openEdit}>Edit Module</button>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value"><span className={`pill ${getStatusPillClass(module.status)}`}>{module.status.replace('_', ' ')}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Wave</div>
            <div className="detail-value">Wave {module.wave}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Team</div>
            <div className="detail-value">{module.team_name}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Progress</div>
            <div className="detail-value">
              <div className="progress-bar" style={{ width: '120px', marginBottom: '4px' }}>
                <div className="progress-fill" style={{ width: `${module.progress}%` }}></div>
              </div>
              {module.progress}%
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Components</div>
            <div className="detail-value">{module.components_count}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Due Date</div>
            <div className="detail-value">
              {module.due_date ? new Date(module.due_date).toLocaleDateString() : '-'}
              {module.is_overdue && <span className="overdue-badge" style={{ marginLeft: '8px' }}>⚠ Overdue</span>}
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Estimated Hours</div>
            <div className="detail-value">{module.estimated_hours || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Actual Hours</div>
            <div className="detail-value">{module.actual_hours || '-'}</div>
          </div>
          <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value">{module.description || 'No description'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(module.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{new Date(module.updated_at).toLocaleString()}</div>
          </div>
        </div>
      </div>
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Module</h2>
              <button className="btn btn-icon" onClick={() => setEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Wave</label>
                <select className="form-select" value={editForm.wave || 1} onChange={e => setEditForm(f => ({ ...f, wave: Number(e.target.value) }))}>
                  {WAVE_OPTIONS.map(w => <option key={w} value={w}>Wave {w}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Team</label>
                <select className="form-select" value={editForm.team_id || ''} onChange={e => setEditForm(f => ({ ...f, team_id: e.target.value }))}>
                  <option value="">Select team...</option>
                  {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-select" value={editForm.status || 'not_started'} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as ModuleStatus }))}>
                  {MODULE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Progress (%)</label>
                <input className="form-input" type="number" min="0" max="100" value={editForm.progress ?? 0} onChange={e => setEditForm(f => ({ ...f, progress: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input className="form-input" type="number" value={editForm.estimated_hours || ''} onChange={e => setEditForm(f => ({ ...f, estimated_hours: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Actual Hours</label>
                <input className="form-input" type="number" value={editForm.actual_hours || ''} onChange={e => setEditForm(f => ({ ...f, actual_hours: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input className="form-input" type="date" value={editForm.due_date || ''} onChange={e => setEditForm(f => ({ ...f, due_date: e.target.value || undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Components Count</label>
                <input className="form-input" type="number" value={editForm.components_count ?? 0} onChange={e => setEditForm(f => ({ ...f, components_count: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>
                {submitting ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}
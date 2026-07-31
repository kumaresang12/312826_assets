import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_application, update_application, delete_application } from '../api-client';
import type { ApplicationResponse, ApplicationUpdate, ApplicationStatus } from '../types';
import { APPLICATION_STATUS_OPTIONS } from '../types';
export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<ApplicationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editData, setEditData] = useState<ApplicationUpdate>({});
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_application(id);
      setApp(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openEdit = () => {
    if (!app) return;
    setEditData({
      name: app.name,
      description: app.description || '',
      wave: app.wave,
      status: app.status,
      tech_lead: app.tech_lead || '',
      progress_percent: app.progress_percent,
      target_bundle_size_kb: app.target_bundle_size_kb || undefined,
      target_lighthouse_score: app.target_lighthouse_score || undefined,
      current_bundle_size_kb: app.current_bundle_size_kb || undefined,
      current_lighthouse_score: app.current_lighthouse_score || undefined,
      rollout_percentage: app.rollout_percentage,
    });
    setShowEdit(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    try {
      await update_application(id, editData);
      setShowEdit(false);
      setToast('Application updated');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async () => {
    if (!id || !window.confirm('Delete this application?')) return;
    try {
      await delete_application(id);
      navigate('/applications');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getStatusPill = (status: ApplicationStatus) => {
    const colors: Record<ApplicationStatus, string> = {
      not_started: 'pill-gray',
      in_progress: 'pill-blue',
      testing: 'pill-orange',
      deployed: 'pill-purple',
      completed: 'pill-green',
    };
    return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="empty-state"><div className="empty-state-text">Error: {error}</div></div>;
  if (!app) return <div className="empty-state"><div className="empty-state-text">Application not found</div></div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{app.name}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value">{getStatusPill(app.status)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Wave</div>
            <div className="detail-value">Wave {app.wave}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Tech Lead</div>
            <div className="detail-value">{app.tech_lead || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Progress</div>
            <div className="detail-value" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div className="progress-bar" style={{ width: '120px' }}>
                <div className="progress-fill" style={{ width: `${app.progress_percent}%` }} />
              </div>
              {app.progress_percent}%
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Rollout</div>
            <div className="detail-value" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div className="progress-bar" style={{ width: '120px' }}>
                <div className="progress-fill success" style={{ width: `${app.rollout_percentage}%` }} />
              </div>
              {app.rollout_percentage}%
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Description</div>
            <div className="detail-value">{app.description || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Target Bundle Size</div>
            <div className="detail-value">{app.target_bundle_size_kb ? `${app.target_bundle_size_kb} KB` : '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Current Bundle Size</div>
            <div className="detail-value">{app.current_bundle_size_kb ? `${app.current_bundle_size_kb} KB` : '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Target Lighthouse Score</div>
            <div className="detail-value">{app.target_lighthouse_score ?? '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Current Lighthouse Score</div>
            <div className="detail-value">{app.current_lighthouse_score ?? '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(app.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{new Date(app.updated_at).toLocaleString()}</div>
          </div>
        </div>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Application</h2>
              <button className="modal-close" onClick={() => setShowEdit(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={editData.name || ''} onChange={(e) => setEditData({ ...editData, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editData.description || ''} onChange={(e) => setEditData({ ...editData, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Wave</label>
                <select className="form-select" value={editData.wave} onChange={(e) => setEditData({ ...editData, wave: Number(e.target.value) })}>
                  {[1, 2, 3, 4, 5].map((w) => (
                    <option key={w} value={w}>Wave {w}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-select" value={editData.status} onChange={(e) => setEditData({ ...editData, status: e.target.value as ApplicationStatus })}>
                  {APPLICATION_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Tech Lead</label>
                <input className="form-input" value={editData.tech_lead || ''} onChange={(e) => setEditData({ ...editData, tech_lead: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Progress (%)</label>
                <input type="number" min="0" max="100" className="form-input" value={editData.progress_percent ?? 0} onChange={(e) => setEditData({ ...editData, progress_percent: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Rollout (%)</label>
                <input type="number" min="0" max="100" className="form-input" value={editData.rollout_percentage ?? 0} onChange={(e) => setEditData({ ...editData, rollout_percentage: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Bundle Size (KB)</label>
                <input type="number" className="form-input" value={editData.target_bundle_size_kb || ''} onChange={(e) => setEditData({ ...editData, target_bundle_size_kb: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Current Bundle Size (KB)</label>
                <input type="number" className="form-input" value={editData.current_bundle_size_kb || ''} onChange={(e) => setEditData({ ...editData, current_bundle_size_kb: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Lighthouse Score</label>
                <input type="number" min="0" max="100" className="form-input" value={editData.target_lighthouse_score || ''} onChange={(e) => setEditData({ ...editData, target_lighthouse_score: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Current Lighthouse Score</label>
                <input type="number" min="0" max="100" className="form-input" value={editData.current_lighthouse_score || ''} onChange={(e) => setEditData({ ...editData, current_lighthouse_score: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') ? 'error' : 'success'}`}>{toast}</div>}
    </div>
  );
}
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_application, update_application } from '../api-client';
import type { ApplicationResponse, ApplicationUpdate, ApplicationStatus, Priority } from '../types';
import { APPLICATION_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
const getStatusPill = (status: ApplicationStatus) => {
  const colors: Record<ApplicationStatus, string> = {
    pending: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow',
    hypercare: 'pill-orange', completed: 'pill-green'
  };
  return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
};
const getPriorityPill = (priority: Priority) => {
  const colors: Record<Priority, string> = {
    low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red'
  };
  return <span className={`pill ${colors[priority]}`}>{priority}</span>;
};
const ApplicationDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<ApplicationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editFormData, setEditFormData] = useState<ApplicationUpdate>({});
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_application(id);
        setApp(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const openEdit = () => {
    if (!app) return;
    setEditFormData({
      description: app.description,
      legacy_tech_stack: app.legacy_tech_stack || '',
      status: app.status,
      priority: app.priority,
      target_date: app.target_date,
      owner_name: app.owner_name || '',
      completion_percentage: app.completion_percentage
    });
    setShowEdit(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    try {
      const updated = await update_application(id, editFormData);
      setApp(updated);
      setShowEdit(false);
      setToast('Application updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error-msg">{error}</div>;
  if (!app) return null;
  return (
    <div>
      <button className="back-btn" onClick={() => navigate('/applications')}>← Back to Applications</button>
      <div className="page-header">
        <h1 className="page-title">{app.name}</h1>
        <button className="btn btn-primary" onClick={openEdit}>Edit</button>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value">{getStatusPill(app.status)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Priority</div>
              <div className="detail-value">{getPriorityPill(app.priority)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Target Date</div>
              <div className="detail-value">{app.target_date}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Owner</div>
              <div className="detail-value">{app.owner_name || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Completion</div>
              <div className="detail-value">
                <div className="progress-wrapper">
                  <div className="progress-bar" style={{ width: '120px' }}>
                    <div className="progress-fill" style={{ width: `${app.completion_percentage}%` }} />
                  </div>
                  <span className="progress-label">{app.completion_percentage}%</span>
                </div>
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Legacy Tech Stack</div>
              <div className="detail-value">{app.legacy_tech_stack || '-'}</div>
            </div>
          </div>
          <div className="detail-item" style={{ marginTop: '1rem' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value">{app.description}</div>
          </div>
          <div className="detail-grid" style={{ marginTop: '1.5rem' }}>
            <div className="detail-item">
              <div className="detail-label">Created At</div>
              <div className="detail-value">{new Date(app.created_at).toLocaleString()}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Updated At</div>
              <div className="detail-value">{new Date(app.updated_at).toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Application</span>
              <button className="modal-close" onClick={() => setShowEdit(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Description</label>
                <textarea className="form-control" value={editFormData.description || ''} onChange={(e) => setEditFormData(p => ({ ...p, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Legacy Tech Stack</label>
                <input className="form-control" value={editFormData.legacy_tech_stack || ''} onChange={(e) => setEditFormData(p => ({ ...p, legacy_tech_stack: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-control" value={editFormData.status || ''} onChange={(e) => setEditFormData(p => ({ ...p, status: e.target.value as ApplicationStatus }))}>
                  {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Priority</label>
                <select className="form-control" value={editFormData.priority || ''} onChange={(e) => setEditFormData(p => ({ ...p, priority: e.target.value as Priority }))}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Target Date</label>
                <input type="date" className="form-control" value={editFormData.target_date || ''} onChange={(e) => setEditFormData(p => ({ ...p, target_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Owner Name</label>
                <input className="form-control" value={editFormData.owner_name || ''} onChange={(e) => setEditFormData(p => ({ ...p, owner_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Completion %</label>
                <input type="number" min="0" max="100" className="form-control" value={editFormData.completion_percentage ?? 0} onChange={(e) => setEditFormData(p => ({ ...p, completion_percentage: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
};
export default ApplicationDetailPage;
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_application, update_application } from '../api-client';
import type { ApplicationResponse, ApplicationUpdate, ApplicationStatus } from '../types';
import { APPLICATION_STATUS_OPTIONS } from '../types';
const statusColors: Record<ApplicationStatus, string> = {
  pending: 'pill-gray',
  in_progress: 'pill-blue',
  testing: 'pill-yellow',
  completed: 'pill-green',
  warranty: 'pill-purple',
};
export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<ApplicationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editData, setEditData] = useState<ApplicationUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_application(id);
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
    setEditData({
      name: item.name,
      description: item.description || '',
      wave: item.wave,
      owner: item.owner || '',
      repository_url: item.repository_url || '',
      status: item.status,
    });
    setShowEdit(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_application(id, editData);
      setItem(updated);
      setShowEdit(false);
      setToast('Application updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  if (loading) return <div className="loading">Loading application...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!item) return <div className="error-message">Application not found</div>;
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{item.name}</h1>
          <span className={`pill ${statusColors[item.status]}`}>{item.status.replace('_', ' ')}</span>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-field">
              <div className="detail-label">Wave</div>
              <div className="detail-value"><span className="wave-badge">Wave {item.wave}</span></div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Owner</div>
              <div className="detail-value">{item.owner || '-'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Repository URL</div>
              <div className="detail-value">{item.repository_url || '-'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Created</div>
              <div className="detail-value">{new Date(item.created_at).toLocaleString()}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Updated</div>
              <div className="detail-value">{new Date(item.updated_at).toLocaleString()}</div>
            </div>
          </div>
          {item.description && (
            <div className="detail-field" style={{ marginTop: '1rem' }}>
              <div className="detail-label">Description</div>
              <div className="detail-value">{item.description}</div>
            </div>
          )}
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
                <label className="form-label">Name</label>
                <input className="form-input" value={editData.name || ''} readOnly />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editData.description || ''} onChange={(e) => setEditData({ ...editData, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Wave <span className="required">*</span></label>
                <select className="form-select" value={editData.wave || 1} onChange={(e) => setEditData({ ...editData, wave: Number(e.target.value) })}>
                  {[1,2,3,4,5,6,7,8,9,10].map((w) => <option key={w} value={w}>{w}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Owner</label>
                <input className="form-input" value={editData.owner || ''} onChange={(e) => setEditData({ ...editData, owner: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Repository URL</label>
                <input className="form-input" value={editData.repository_url || ''} onChange={(e) => setEditData({ ...editData, repository_url: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status <span className="required">*</span></label>
                <select className="form-select" value={editData.status || 'pending'} onChange={(e) => setEditData({ ...editData, status: e.target.value as ApplicationStatus })}>
                  {APPLICATION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting} onClick={handleUpdate}>
                {submitting ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
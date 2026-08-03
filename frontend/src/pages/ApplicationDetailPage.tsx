import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_application, update_application } from '../api-client';
import type { ApplicationResponse, ApplicationUpdate, ApplicationStatus } from '../types';
import { APPLICATION_STATUS_OPTIONS, WAVE_OPTIONS } from '../types';

export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<ApplicationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<ApplicationUpdate>({});
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_application(id);
      setItem(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const openEdit = () => {
    if (!item) return;
    setForm({
      name: item.name,
      description: item.description,
      wave: item.wave,
      status: item.status,
      progress: item.progress,
      owner: item.owner,
      target_date: item.target_date,
    });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    if (!id) return;
    try {
      const updated = await update_application(id, form);
      setItem(updated);
      setShowModal(false);
      showToast('Application updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const statusColors: Record<string, string> = {
    not_started: 'pill-gray',
    in_progress: 'pill-blue',
    testing: 'pill-yellow',
    deployed: 'pill-purple',
    completed: 'pill-green',
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!item) return null;

  return (
    <div>
      <a className="back-link" onClick={() => navigate(-1)} style={{ cursor: 'pointer' }}>← Back</a>
      <div className="page-header">
        <h1 className="page-title">{item.name}</h1>
        <button className="btn btn-primary" onClick={openEdit}>Edit</button>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Name</div>
              <div className="detail-value">{item.name}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Wave</div>
              <div className="detail-value">Wave {item.wave}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value"><span className={`pill ${statusColors[item.status]}`}>{item.status.replace('_', ' ')}</span></div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Progress</div>
              <div className="detail-value">
                <div className="progress-bar" style={{ width: 150 }}>
                  <div className="progress-fill" style={{ width: `${item.progress}%` }} />
                </div>
                <span className="progress-text">{item.progress}%</span>
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Owner</div>
              <div className="detail-value">{item.owner || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Target Date</div>
              <div className="detail-value">{item.target_date ? new Date(item.target_date).toLocaleDateString() : '-'}</div>
            </div>
            <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
              <div className="detail-label">Description</div>
              <div className="detail-value">{item.description}</div>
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
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Application</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Wave</label>
                <select className="form-select" value={form.wave || 1} onChange={(e) => setForm({ ...form, wave: Number(e.target.value) })}>
                  {WAVE_OPTIONS.map((w) => (
                    <option key={w} value={w}>Wave {w}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || 'not_started'} onChange={(e) => setForm({ ...form, status: e.target.value as ApplicationStatus })}>
                  {APPLICATION_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Progress (%)</label>
                <input className="form-input" type="number" min="0" max="100" value={form.progress ?? 0} onChange={(e) => setForm({ ...form, progress: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Owner</label>
                <input className="form-input" value={form.owner || ''} onChange={(e) => setForm({ ...form, owner: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Date</label>
                <input className="form-input" type="date" value={form.target_date || ''} onChange={(e) => setForm({ ...form, target_date: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_migration, update_migration } from '../api-client';
import type { MigrationResponse, MigrationUpdate } from '../types';
import { MIGRATION_STATUS_OPTIONS } from '../types';
export default function MigrationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<MigrationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<MigrationUpdate>({});
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_migration(id);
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
  const openEditModal = () => {
    if (!item) return;
    setForm({
      name: item.name,
      description: item.description,
      start_date: item.start_date,
      target_date: item.target_date,
      status: item.status,
      progress: item.progress,
      components_count: item.components_count,
      components_migrated: item.components_migrated,
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    if (!id) return;
    try {
      const updated = await update_migration(id, form);
      setItem(updated);
      setShowModal(false);
      setToast('Migration updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!item) return <div className="error-message">Migration not found</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{item.name}</h1>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value"><span className={`pill pill-${item.status}`}>{item.status.replace('_', ' ')}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Progress</div>
            <div className="detail-value">
              <div className="progress-wrapper">
                <div className="progress-bar" style={{ width: '150px' }}>
                  <div className="progress-fill" style={{ width: `${item.progress}%` }} />
                </div>
                <span className="progress-text">{item.progress}%</span>
              </div>
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Start Date</div>
            <div className="detail-value">{item.start_date}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Target Date</div>
            <div className="detail-value">{item.target_date}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Components</div>
            <div className="detail-value">{item.components_migrated} / {item.components_count}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(item.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value">{item.description}</div>
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
          <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">Edit Migration</h2>
            <div className="form-group">
              <label className="form-label">Name</label>
              <input className="form-input" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Start Date</label>
              <input type="date" className="form-input" value={form.start_date || ''} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Target Date</label>
              <input type="date" className="form-input" value={form.target_date || ''} onChange={(e) => setForm({ ...form, target_date: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-select" value={form.status || ''} onChange={(e) => setForm({ ...form, status: e.target.value as MigrationUpdate['status'] })}>
                {MIGRATION_STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>{s.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Progress (%)</label>
              <input type="number" className="form-input" min="0" max="100" value={form.progress ?? 0} onChange={(e) => setForm({ ...form, progress: Number(e.target.value) })} />
            </div>
            <div className="form-group">
              <label className="form-label">Components Count</label>
              <input type="number" className="form-input" min="0" value={form.components_count ?? 0} onChange={(e) => setForm({ ...form, components_count: Number(e.target.value) })} />
            </div>
            <div className="form-group">
              <label className="form-label">Components Migrated</label>
              <input type="number" className="form-input" min="0" value={form.components_migrated ?? 0} onChange={(e) => setForm({ ...form, components_migrated: Number(e.target.value) })} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
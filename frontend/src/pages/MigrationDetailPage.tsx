import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_migration, update_migration, execute_migration, rollback_migration } from '../api-client';
import type { MigrationResponse, MigrationUpdate, MigrationStatus, Priority } from '../types';
import { PRIORITY_OPTIONS } from '../types';
const statusColors: Record<MigrationStatus, string> = {
  pending: 'pill-yellow',
  in_progress: 'pill-blue',
  completed: 'pill-green',
  failed: 'pill-red',
  rolled_back: 'pill-orange'
};
const priorityColors: Record<Priority, string> = {
  low: 'pill-gray',
  medium: 'pill-blue',
  high: 'pill-orange',
  critical: 'pill-red'
};
export default function MigrationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [migration, setMigration] = useState<MigrationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState<MigrationUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [actionPending, setActionPending] = useState(false);
  const fetchData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_migration(id);
      setMigration(data);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchData();
  }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openEdit = () => {
    if (!migration) return;
    setFormData({
      name: migration.name,
      priority: migration.priority,
      scheduled_at: migration.scheduled_at,
      notes: migration.notes
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await update_migration(id, formData);
      setToast('Migration updated');
      setShowModal(false);
      fetchData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleExecute = async () => {
    if (!id || !window.confirm('Start migration?')) return;
    setActionPending(true);
    try {
      await execute_migration(id);
      setToast('Migration started');
      fetchData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionPending(false);
    }
  };
  const handleRollback = async () => {
    if (!id || !window.confirm('Rollback migration?')) return;
    setActionPending(true);
    try {
      await rollback_migration(id);
      setToast('Migration rolled back');
      fetchData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionPending(false);
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!migration) return null;
  return (
    <div>
      <div className="detail-page">
        <div className="detail-header">
          <div>
            <h1 className="detail-title">{migration.name}</h1>
            <span className={`pill ${statusColors[migration.status]}`}>{migration.status}</span>
            <span className={`pill ${priorityColors[migration.priority]}`} style={{ marginLeft: '0.5rem' }}>{migration.priority}</span>
          </div>
          <div className="detail-actions">
            <button className="btn btn-secondary" onClick={() => navigate('/migrations')}>← Back</button>
            <button className="btn btn-primary" onClick={openEdit}>Edit</button>
            <button className="btn btn-primary" onClick={handleExecute} disabled={actionPending}>▶️ Execute</button>
            <button className="btn btn-secondary" onClick={handleRollback} disabled={actionPending}>↩️ Rollback</button>
          </div>
        </div>
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Migration Number</div>
            <div className="detail-value">{migration.migration_number}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">ID</div>
            <div className="detail-value">{migration.id}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Source Component</div>
            <div className="detail-value">{migration.source_component}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Target Resource</div>
            <div className="detail-value">{migration.target_resource_name}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Progress</div>
            <div className="detail-value">
              <div className="progress-bar" style={{ width: '200px' }}>
                <div className="progress-fill" style={{ width: `${migration.progress_percent}%` }}></div>
                <span className="progress-text">{migration.progress_percent}%</span>
              </div>
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Data Size</div>
            <div className="detail-value">{migration.data_size_gb ? `${migration.data_size_gb} GB` : '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Scheduled At</div>
            <div className="detail-value">{migration.scheduled_at ? new Date(migration.scheduled_at).toLocaleString() : '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Started At</div>
            <div className="detail-value">{migration.started_at ? new Date(migration.started_at).toLocaleString() : '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Completed At</div>
            <div className="detail-value">{migration.completed_at ? new Date(migration.completed_at).toLocaleString() : '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(migration.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{new Date(migration.updated_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Notes</div>
            <div className="detail-value">{migration.notes || '-'}</div>
          </div>
          {migration.error_message && (
            <div className="detail-item">
              <div className="detail-label">Error Message</div>
              <div className="detail-value" style={{ color: 'var(--danger)' }}>{migration.error_message}</div>
            </div>
          )}
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Migration</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-control" value={formData.name || ''} onChange={e => setFormData(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Priority</label>
                <select className="form-control" value={formData.priority || ''} onChange={e => setFormData(f => ({ ...f, priority: e.target.value as Priority }))}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Scheduled At</label>
                <input type="datetime-local" className="form-control" value={formData.scheduled_at?.slice(0, 16) || ''} onChange={e => setFormData(f => ({ ...f, scheduled_at: e.target.value ? new Date(e.target.value).toISOString() : null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-control" value={formData.notes || ''} onChange={e => setFormData(f => ({ ...f, notes: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
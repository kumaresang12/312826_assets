import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_application, update_application, create_execution, list_waves } from '../api-client';
import type { ApplicationResponse, ApplicationUpdate, WaveResponse } from '../types';
import { APPLICATION_STATUS_OPTIONS, ENVIRONMENT_OPTIONS } from '../types';
function getStatusPill(status: string) {
  const styles: Record<string, string> = {
    not_started: 'pill pill-gray',
    in_progress: 'pill pill-blue',
    migrated: 'pill pill-green',
    failed: 'pill pill-red',
    rolled_back: 'pill pill-orange'
  };
  return <span className={styles[status] || 'pill pill-gray'}>{status.replace('_', ' ')}</span>;
}
export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<ApplicationResponse | null>(null);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [starting, setStarting] = useState(false);
  const [form, setForm] = useState<ApplicationUpdate>({});
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [appData, waveRes] = await Promise.all([
          get_application(id),
          list_waves({ page_size: 100 })
        ]);
        setApp(appData);
        setWaves(waveRes.items);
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
    if (!app) return;
    setForm({
      name: app.name,
      description: app.description || '',
      environment: app.environment,
      status: app.status,
      wave_id: app.wave_id,
      owner: app.owner || '',
      source_infrastructure: app.source_infrastructure || '',
      target_infrastructure: app.target_infrastructure || '',
      scheduled_date: app.scheduled_date
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    if (!id) return;
    try {
      const updated = await update_application(id, form);
      setApp(updated);
      setShowModal(false);
      setToast('Application updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStartMigration = async () => {
    if (!id) return;
    setStarting(true);
    try {
      await create_execution({ application_id: id });
      setToast('Migration execution started');
      navigate('/executions');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setStarting(false);
    }
  };
  if (loading) return <div className="loading">Loading application...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!app) return <div className="error-message">Application not found</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{app.name}</h1>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-secondary" onClick={openEditModal}>Edit</button>
          <button
            className="btn btn-primary"
            onClick={handleStartMigration}
            disabled={starting || app.status === 'migrated'}
          >
            {starting ? 'Starting...' : 'Start Migration'}
          </button>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value">{getStatusPill(app.status)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Environment</div>
              <div className="detail-value"><span className="pill pill-gray">{app.environment}</span></div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Wave</div>
              <div className="detail-value">{app.wave_name || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Owner</div>
              <div className="detail-value">{app.owner || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Source Infrastructure</div>
              <div className="detail-value">{app.source_infrastructure || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Target Infrastructure</div>
              <div className="detail-value">{app.target_infrastructure || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Scheduled Date</div>
              <div className="detail-value">{app.scheduled_date ? new Date(app.scheduled_date).toLocaleDateString() : '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created</div>
              <div className="detail-value">{new Date(app.created_at).toLocaleString()}</div>
            </div>
          </div>
          {app.description && (
            <div style={{ marginTop: '1.5rem' }}>
              <div className="detail-label">Description</div>
              <div className="detail-value">{app.description}</div>
            </div>
          )}
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Application</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.name || ''}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-input"
                  value={form.description || ''}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Environment</label>
                <select
                  className="form-input"
                  value={form.environment || ''}
                  onChange={e => setForm(f => ({ ...f, environment: e.target.value as ApplicationUpdate['environment'] }))}
                >
                  {ENVIRONMENT_OPTIONS.map(e => (
                    <option key={e} value={e}>{e}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-input"
                  value={form.status || ''}
                  onChange={e => setForm(f => ({ ...f, status: e.target.value as ApplicationUpdate['status'] }))}
                >
                  {APPLICATION_STATUS_OPTIONS.map(s => (
                    <option key={s} value={s}>{s.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Wave</label>
                <select
                  className="form-input"
                  value={form.wave_id || ''}
                  onChange={e => setForm(f => ({ ...f, wave_id: e.target.value || null }))}
                >
                  <option value="">No Wave</option>
                  {waves.map(w => (
                    <option key={w.id} value={w.id}>{w.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Owner</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.owner || ''}
                  onChange={e => setForm(f => ({ ...f, owner: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Source Infrastructure</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.source_infrastructure || ''}
                  onChange={e => setForm(f => ({ ...f, source_infrastructure: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Target Infrastructure</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.target_infrastructure || ''}
                  onChange={e => setForm(f => ({ ...f, target_infrastructure: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Scheduled Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={form.scheduled_date || ''}
                  onChange={e => setForm(f => ({ ...f, scheduled_date: e.target.value || null }))}
                />
              </div>
            </div>
            <div className="modal-footer">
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
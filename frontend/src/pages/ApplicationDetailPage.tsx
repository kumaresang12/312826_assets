import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_application, update_application, list_waves, create_execution } from '../api-client';
import type { ApplicationResponse, ApplicationUpdate, WaveResponse, TargetEnvironment } from '../types';
import { APPLICATION_STATUS_OPTIONS, TARGET_ENVIRONMENT_OPTIONS } from '../types';
export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<ApplicationResponse | null>(null);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<ApplicationUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [appData, wavesData] = await Promise.all([
          get_application(id),
          list_waves({ page_size: 100 }),
        ]);
        setApp(appData);
        setWaves(wavesData.items);
      } catch (e) {
        showToast((e as Error).message, 'error');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const openEditModal = () => {
    if (!app) return;
    setForm({
      name: app.name,
      description: app.description || '',
      owner: app.owner,
      target_environment: app.target_environment,
      status: app.status,
      priority: app.priority,
      wave_id: app.wave_id,
      dependencies: app.dependencies || '',
      notes: app.notes || '',
    });
    setShowModal(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_application(id, form);
      setApp(updated);
      showToast('Application updated', 'success');
      setShowModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleStartMigration = async () => {
    if (!app) return;
    try {
      const exec = await create_execution({ application_id: app.id, wave_id: app.wave_id });
      showToast('Migration started', 'success');
      navigate(`/executions/${exec.id}`);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const getStatusClass = (status: string) => {
    switch (status) {
      case 'pending': return 'pill-gray';
      case 'in_progress': return 'pill-blue';
      case 'migrated': return 'pill-green';
      case 'failed': return 'pill-red';
      case 'rollback': return 'pill-orange';
      default: return 'pill-gray';
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!app) return <div className="card">Application not found</div>;
  const priorityLabels = ['', 'Critical', 'High', 'Medium', 'Low', 'Lowest'];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{app.name}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-secondary" onClick={openEditModal}>Edit</button>
          <button className="btn btn-primary" onClick={handleStartMigration} disabled={app.status === 'in_progress'}>
            Start Migration
          </button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value">
              <span className={`pill ${getStatusClass(app.status)}`}>{app.status}</span>
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Owner</div>
            <div className="detail-value">{app.owner}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Target Environment</div>
            <div className="detail-value">
              <span className="pill pill-blue">{app.target_environment}</span>
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Priority</div>
            <div className="detail-value">
              <span className={`pill priority-${app.priority}`}>{priorityLabels[app.priority]}</span>
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Wave</div>
            <div className="detail-value">{app.wave_name || '—'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(app.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{new Date(app.updated_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Dependencies</div>
            <div className="detail-value">{app.dependencies || '—'}</div>
          </div>
        </div>
        {app.description && (
          <div style={{ marginTop: '1.5rem' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value">{app.description}</div>
          </div>
        )}
        {app.notes && (
          <div style={{ marginTop: '1rem' }}>
            <div className="detail-label">Notes</div>
            <div className="detail-value">{app.notes}</div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Application</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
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
                <label className="form-label">Owner</label>
                <input className="form-input" value={form.owner || ''} onChange={(e) => setForm({ ...form, owner: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Environment</label>
                <select className="form-select" value={form.target_environment || ''} onChange={(e) => setForm({ ...form, target_environment: e.target.value as TargetEnvironment })}>
                  {TARGET_ENVIRONMENT_OPTIONS.map((e) => <option key={e} value={e}>{e}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || ''} onChange={(e) => setForm({ ...form, status: e.target.value as typeof APPLICATION_STATUS_OPTIONS[number] })}>
                  {APPLICATION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={form.priority || 3} onChange={(e) => setForm({ ...form, priority: Number(e.target.value) })}>
                  <option value={1}>1 - Critical</option>
                  <option value={2}>2 - High</option>
                  <option value={3}>3 - Medium</option>
                  <option value={4}>4 - Low</option>
                  <option value={5}>5 - Lowest</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Wave</label>
                <select className="form-select" value={form.wave_id || ''} onChange={(e) => setForm({ ...form, wave_id: e.target.value || null })}>
                  <option value="">No wave assigned</option>
                  {waves.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Dependencies</label>
                <input className="form-input" value={form.dependencies || ''} onChange={(e) => setForm({ ...form, dependencies: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>
                {submitting ? 'Saving...' : 'Update'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_application, update_application, list_waves } from '../api-client';
import type { ApplicationResponse, ApplicationUpdate, WaveResponse, ApplicationStatus, Criticality } from '../types';
import { APPLICATION_STATUS_OPTIONS, CRITICALITY_OPTIONS } from '../types';

const statusColors: Record<ApplicationStatus, string> = {
  not_started: 'pill-gray',
  in_progress: 'pill-blue',
  migrated: 'pill-green',
  failed: 'pill-red',
  on_hold: 'pill-yellow'
};

const criticalityColors: Record<Criticality, string> = {
  low: 'pill-gray',
  medium: 'pill-blue',
  high: 'pill-orange',
  critical: 'pill-red'
};

export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [application, setApplication] = useState<ApplicationResponse | null>(null);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<ApplicationUpdate>({});

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [app, wavesRes] = await Promise.all([
          get_application(id),
          list_waves({ page_size: 100 })
        ]);
        setApplication(app);
        setWaves(wavesRes.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const openEdit = () => {
    if (!application) return;
    setEditForm({
      name: application.name,
      description: application.description || '',
      owner: application.owner || '',
      criticality: application.criticality,
      status: application.status,
      wave_id: application.wave_id,
      source_environment: application.source_environment || '',
      target_environment: application.target_environment || ''
    });
    setEditOpen(true);
  };

  const handleEdit = async () => {
    if (!id) return;
    try {
      const updated = await update_application(id, editForm);
      setApplication(updated);
      setEditOpen(false);
      setToast('Application updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  if (loading) {
    return <div className="loading"><div className="spinner"></div>Loading...</div>;
  }

  if (error || !application) {
    return <div className="card card-body" style={{ color: 'var(--danger)' }}>Error: {error || 'Application not found'}</div>;
  }

  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{application.name}</h1>
          <div style={{ marginTop: '0.5rem' }}>
            <span className={`pill ${statusColors[application.status]}`}>{application.status.replace('_', ' ')}</span>
            <span className={`pill ${criticalityColors[application.criticality]}`} style={{ marginLeft: '0.5rem' }}>{application.criticality}</span>
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-field">
              <div className="detail-label">Owner</div>
              <div className="detail-value">{application.owner || '-'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Wave</div>
              <div className="detail-value">{application.wave_name || '-'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Source Environment</div>
              <div className="detail-value">{application.source_environment || '-'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Target Environment</div>
              <div className="detail-value">{application.target_environment || '-'}</div>
            </div>
            <div className="detail-field" style={{ gridColumn: '1 / -1' }}>
              <div className="detail-label">Description</div>
              <div className="detail-value">{application.description || '-'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Created At</div>
              <div className="detail-value">{new Date(application.created_at).toLocaleString()}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Updated At</div>
              <div className="detail-value">{new Date(application.updated_at).toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>
      {editOpen && (
        <div className="modal-overlay" onClick={() => setEditOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Application</h3>
              <button className="modal-close" onClick={() => setEditOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-control" value={editForm.name || ''} onChange={e => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-control" value={editForm.description || ''} onChange={e => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Owner</label>
                <input className="form-control" value={editForm.owner || ''} onChange={e => setEditForm({ ...editForm, owner: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Criticality</label>
                <select className="form-control" value={editForm.criticality || 'medium'} onChange={e => setEditForm({ ...editForm, criticality: e.target.value as Criticality })}>
                  {CRITICALITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-control" value={editForm.status || 'not_started'} onChange={e => setEditForm({ ...editForm, status: e.target.value as ApplicationStatus })}>
                  {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Wave</label>
                <select className="form-control" value={editForm.wave_id || ''} onChange={e => setEditForm({ ...editForm, wave_id: e.target.value || null })}>
                  <option value="">None</option>
                  {waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Source Environment</label>
                <input className="form-control" value={editForm.source_environment || ''} onChange={e => setEditForm({ ...editForm, source_environment: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Environment</label>
                <input className="form-control" value={editForm.target_environment || ''} onChange={e => setEditForm({ ...editForm, target_environment: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}
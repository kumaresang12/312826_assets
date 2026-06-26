import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_deployment, update_deployment, rollback_deployment } from '../api-client';
import type { DeploymentResponse, DeploymentUpdate, DeploymentStatus } from '../types';
import { DEPLOYMENT_STATUS_OPTIONS } from '../types';

function getStatusPill(status: string) {
  const map: Record<string, string> = { pending: 'pill-gray', in_progress: 'pill-blue', canary: 'pill-yellow', rolling_out: 'pill-orange', completed: 'pill-green', rolled_back: 'pill-red', failed: 'pill-dark-red' };
  return map[status] || 'pill-gray';
}

function getEnvBadge(env: string) {
  const map: Record<string, string> = { development: 'pill-gray', staging: 'pill-yellow', production: 'pill-green' };
  return map[env] || 'pill-gray';
}

export default function DeploymentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<DeploymentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [rollbackOpen, setRollbackOpen] = useState(false);
  const [form, setForm] = useState<DeploymentUpdate>({});
  const [rollbackReason, setRollbackReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_deployment(id);
        setItem(data);
        setForm({ status: data.status, rollout_percentage: data.rollout_percentage, release_notes: data.release_notes || '' });
      } catch (e) { setError((e as Error).message); } finally { setLoading(false); }
    };
    load();
  }, [id]);

  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const handleUpdate = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_deployment(id, form);
      setItem(updated);
      setEditOpen(false);
      setToast('Deployment updated');
    } catch (e) { setToast((e as Error).message); } finally { setSaving(false); }
  };

  const handleRollback = async () => {
    if (!id || !rollbackReason.trim()) return;
    setSaving(true);
    try {
      const updated = await rollback_deployment(id, { reason: rollbackReason });
      setItem(updated);
      setRollbackOpen(false);
      setRollbackReason('');
      setToast('Deployment rolled back');
    } catch (e) { setToast((e as Error).message); } finally { setSaving(false); }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error || !item) return <div className="empty-state"><p className="empty-state-title">Error</p><p>{error || 'Not found'}</p></div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Deployment: {item.version}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={() => setEditOpen(true)}>Edit</button>
          {item.status !== 'rolled_back' && item.status !== 'failed' && (
            <button className="btn btn-danger" onClick={() => setRollbackOpen(true)}>Rollback</button>
          )}
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Version</div><div className="detail-value">{item.version}</div></div>
            <div className="detail-item"><div className="detail-label">Environment</div><div className="detail-value"><span className={`pill ${getEnvBadge(item.environment)}`}>{item.environment}</span></div></div>
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${getStatusPill(item.status)}`}>{item.status.replace('_', ' ')}</span></div></div>
            <div className="detail-item"><div className="detail-label">Rollout</div><div className="detail-value">{item.rollout_percentage}%</div></div>
            <div className="detail-item"><div className="detail-label">Components</div><div className="detail-value">{item.component_ids.length} component(s)</div></div>
            <div className="detail-item"><div className="detail-label">Deployed At</div><div className="detail-value">{item.deployed_at ? new Date(item.deployed_at).toLocaleString() : '—'}</div></div>
            <div className="detail-item" style={{ gridColumn: 'span 2' }}><div className="detail-label">Release Notes</div><div className="detail-value">{item.release_notes || '—'}</div></div>
            {item.rollback_reason && <div className="detail-item" style={{ gridColumn: 'span 2' }}><div className="detail-label">Rollback Reason</div><div className="detail-value" style={{ color: 'var(--color-error)' }}>{item.rollback_reason}</div></div>}
            <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(item.created_at).toLocaleString()}</div></div>
            <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(item.updated_at).toLocaleString()}</div></div>
          </div>
        </div>
      </div>
      {editOpen && (
        <div className="modal-overlay" onClick={() => setEditOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Edit Deployment</span><button className="modal-close" onClick={() => setEditOpen(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status || ''} onChange={(e) => setForm({ ...form, status: e.target.value as DeploymentStatus })}>{DEPLOYMENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Rollout %</label><input type="number" min={0} max={100} className="form-input" value={form.rollout_percentage || 0} onChange={(e) => setForm({ ...form, rollout_percentage: Number(e.target.value) })} /></div>
              <div className="form-group"><label className="form-label">Release Notes</label><textarea className="form-textarea" value={form.release_notes || ''} onChange={(e) => setForm({ ...form, release_notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditOpen(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving} onClick={handleUpdate}>{saving ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {rollbackOpen && (
        <div className="modal-overlay" onClick={() => setRollbackOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Rollback Deployment</span><button className="modal-close" onClick={() => setRollbackOpen(false)}>&times;</button></div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem', color: 'var(--color-text-muted)' }}>This will rollback deployment <strong>{item.version}</strong> in <strong>{item.environment}</strong>.</p>
              <div className="form-group"><label className="form-label required">Reason</label><textarea className="form-textarea" placeholder="Explain why this deployment needs to be rolled back..." value={rollbackReason} onChange={(e) => setRollbackReason(e.target.value)} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setRollbackOpen(false)}>Cancel</button>
              <button className="btn btn-danger" disabled={saving || !rollbackReason.trim()} onClick={handleRollback}>{saving ? 'Rolling back...' : 'Confirm Rollback'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
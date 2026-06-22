import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_deployment, rollback_deployment } from '../api-client';
import type { DeploymentResponse } from '../types';

function getStatusPill(status: string): string {
  const map: Record<string, string> = { queued: 'pill-gray', running: 'pill-blue', success: 'pill-green', failed: 'pill-red', rolled_back: 'pill-orange' };
  return map[status] || 'pill-gray';
}
function formatDuration(seconds: number | null): string {
  if (seconds === null) return '-';
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
  return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
}

export default function DeploymentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [dep, setDep] = useState<DeploymentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [showRollback, setShowRollback] = useState(false);
  const [rollbackReason, setRollbackReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_deployment(id);
        setDep(data);
      } catch (e) { setToast((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);

  const handleRollback = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await rollback_deployment(id, { reason: rollbackReason });
      setDep(updated);
      setShowRollback(false);
      setToast('Rollback initiated');
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (!dep) return <div className="card">Deployment not found</div>;

  const canRollback = dep.status === 'running' || dep.status === 'success';

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">{dep.deployment_number}</h1>
          <span className={`pill ${getStatusPill(dep.status)}`}>{dep.status.replace('_', ' ')}</span>
        </div>
        {canRollback && <button className="btn btn-danger" onClick={() => setShowRollback(true)}>Rollback</button>}
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Deployment Number</div><div className="detail-value">{dep.deployment_number}</div></div>
          <div className="detail-item"><div className="detail-label">Application</div><div className="detail-value"><span className="link" onClick={() => navigate(`/applications/${dep.application_id}`)}>{dep.application_code} - {dep.application_name}</span></div></div>
          <div className="detail-item"><div className="detail-label">Wave</div><div className="detail-value">{dep.wave_name ? <span className="link" onClick={() => navigate(`/waves/${dep.wave_id}`)}>{dep.wave_name}</span> : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Deployment Type</div><div className="detail-value">{dep.deployment_type.replace('_', ' ')}</div></div>
          <div className="detail-item"><div className="detail-label">Started</div><div className="detail-value">{dep.started_at ? new Date(dep.started_at).toLocaleString() : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Completed</div><div className="detail-value">{dep.completed_at ? new Date(dep.completed_at).toLocaleString() : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Duration</div><div className="detail-value">{formatDuration(dep.duration_seconds)}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(dep.created_at).toLocaleString()}</div></div>
        </div>
        {dep.notes && <div style={{ marginTop: '1.5rem' }}><div className="detail-label">Notes</div><p style={{ marginTop: '0.5rem' }}>{dep.notes}</p></div>}
        {dep.rollback_reason && <div style={{ marginTop: '1rem' }}><div className="detail-label">Rollback Reason</div><p style={{ marginTop: '0.5rem', color: 'var(--color-error)' }}>{dep.rollback_reason}</p></div>}
      </div>
      {showRollback && (
        <div className="modal-overlay" onClick={() => setShowRollback(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Rollback {dep.deployment_number}</h3><button className="modal-close" onClick={() => setShowRollback(false)}>×</button></div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem' }}>Are you sure you want to rollback this deployment?</p>
              <div className="form-group"><label className="form-label">Reason (optional)</label><textarea className="form-textarea" value={rollbackReason} onChange={e => setRollbackReason(e.target.value)} placeholder="Enter reason for rollback" /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowRollback(false)}>Cancel</button><button className="btn btn-danger" onClick={handleRollback} disabled={submitting}>{submitting ? 'Rolling back...' : 'Confirm Rollback'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_build, cancel_build } from '../api-client';
import type { BuildResponse } from '../types';
function formatDuration(seconds: number | null): string {
  if (seconds === null) return '-';
  if (seconds < 60) return '< 1m';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}m ${s}s`;
}
export default function CancelPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [build, setBuild] = useState<BuildResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const b = await get_build(id);
        setBuild(b);
      } catch (e) { setToast((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 4000); return () => clearTimeout(t); } }, [toast]);
  const handleCancel = async () => {
    if (!id || !window.confirm('Cancel this build?')) return;
    setCancelling(true);
    try {
      const updated = await cancel_build(id);
      setBuild(updated);
      setToast('Build cancelled');
    } catch (e) { setToast((e as Error).message); }
    finally { setCancelling(false); }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!build) return <div className="empty-state"><div className="empty-state-title">Build not found</div></div>;
  const canCancel = build.status === 'pending' || build.status === 'running';
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">Build #{build.build_number}</h1>
          <p className="detail-subtitle">{build.pipeline_name}</p>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          {canCancel && (
            <button className="btn btn-danger" onClick={handleCancel} disabled={cancelling}>
              {cancelling ? 'Cancelling...' : 'Cancel Build'}
            </button>
          )}
        </div>
      </div>
      <div className="detail-card">
        <div className="detail-grid">
          <div className="detail-item"><label>Status</label><span className={`pill pill-${build.status}`}>{build.status}</span></div>
          <div className="detail-item"><label>Branch</label><span>{build.branch}</span></div>
          <div className="detail-item"><label>Commit</label><span className="commit-sha" title={build.commit_sha || ''}>{build.commit_sha ? build.commit_sha.slice(0, 7) : '-'}</span></div>
          <div className="detail-item"><label>Duration</label><span>{formatDuration(build.duration_seconds)}</span></div>
          <div className="detail-item"><label>Started</label><span>{build.started_at ? new Date(build.started_at).toLocaleString() : '-'}</span></div>
          <div className="detail-item"><label>Finished</label><span>{build.finished_at ? new Date(build.finished_at).toLocaleString() : '-'}</span></div>
        </div>
        {build.commit_message && (
          <div style={{ marginTop: '1rem' }}>
            <label style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Commit Message</label>
            <p style={{ marginTop: '0.25rem' }}>{build.commit_message}</p>
          </div>
        )}
      </div>
      {build.logs && (
        <div className="detail-card">
          <h2 className="detail-section-title">Logs</h2>
          <div className="logs-container">{build.logs}</div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
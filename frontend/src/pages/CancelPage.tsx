import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_build, cancel_build } from '../api-client';
import type { BuildResponse } from '../types';
function formatDate(date: string | null): string {
  if (!date) return '-';
  return new Date(date).toLocaleString();
}
function formatDuration(seconds: number | null): string {
  if (seconds === null) return '-';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}
function getStatusClass(status: string): string {
  const map: Record<string, string> = { pending: 'pill-pending', running: 'pill-running', success: 'pill-success', failed: 'pill-failed', cancelled: 'pill-cancelled' };
  return map[status] || 'pill-gray';
}
export default function BuildDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [build, setBuild] = useState<BuildResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_build(id);
        setBuild(data);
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
  const handleCancel = async () => {
    if (!build || !window.confirm(`Cancel build ${build.build_number}?`)) return;
    setCancelling(true);
    try {
      const updated = await cancel_build(build.id);
      setBuild(updated);
      showToast('Build cancelled', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setCancelling(false);
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!build) return <div className="empty-state"><div className="empty-state-text">Build not found</div></div>;
  const canCancel = build.status === 'pending' || build.status === 'running';
  return (
    <div>
      <button className="btn btn-secondary back-btn" onClick={() => navigate(-1)}>← Back</button>
      <div className="page-header">
        <h1 className="page-title">Build {build.build_number}</h1>
        {canCancel && (
          <button className="btn btn-secondary" onClick={handleCancel} disabled={cancelling}>
            {cancelling ? '⏳ Cancelling...' : '⏹ Cancel Build'}
          </button>
        )}
      </div>
      <div className="detail-grid">
        <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${getStatusClass(build.status)}`}>{build.status}</span></div></div>
        <div className="detail-item"><div className="detail-label">Pipeline</div><div className="detail-value">{build.pipeline_name}</div></div>
        <div className="detail-item"><div className="detail-label">Branch</div><div className="detail-value">{build.branch}</div></div>
        <div className="detail-item"><div className="detail-label">Commit SHA</div><div className="detail-value">{build.commit_sha || '-'}</div></div>
        <div className="detail-item"><div className="detail-label">Duration</div><div className="detail-value">{formatDuration(build.duration_seconds)}</div></div>
        <div className="detail-item"><div className="detail-label">Started</div><div className="detail-value">{formatDate(build.started_at)}</div></div>
        <div className="detail-item"><div className="detail-label">Finished</div><div className="detail-value">{formatDate(build.finished_at)}</div></div>
        <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{formatDate(build.created_at)}</div></div>
      </div>
      {build.error_message && (
        <div className="card" style={{ padding: '1rem', marginBottom: '1rem', background: '#fee2e2', border: '1px solid #fca5a5' }}>
          <strong>Error:</strong> {build.error_message}
        </div>
      )}
      {build.logs && (
        <>
          <h2 className="section-title">Logs</h2>
          <div className="card" style={{ padding: '1rem' }}>
            <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'monospace', fontSize: '0.875rem', margin: 0 }}>{build.logs}</pre>
          </div>
        </>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}
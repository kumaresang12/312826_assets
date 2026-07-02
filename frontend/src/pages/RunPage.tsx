import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_pipeline, update_pipeline, delete_pipeline, run_pipeline, pause_pipeline, resume_pipeline, list_executions } from '../api-client';
import type { Pipeline, PipelineUpdate, Execution } from '../types';
import { SYNC_MODE_OPTIONS } from '../types';
const sourceTypeLabels: Record<string, string> = { sql_server: 'SQL Server', oracle: 'Oracle' };
const syncModeLabels: Record<string, string> = { full: 'Full Sync', incremental: 'Incremental', dual_write: 'Dual Write' };
function getStatusClass(status: string): string {
  const map: Record<string, string> = { active: 'pill-active', paused: 'pill-paused', error: 'pill-error', completed: 'pill-completed', running: 'pill-running', failed: 'pill-failed', cancelled: 'pill-cancelled' };
  return map[status] || 'pill-info';
}
function formatDuration(seconds: number | null): string {
  if (seconds === null) return '-';
  if (seconds < 1) return '< 1s';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}
export default function PipelineDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [pipeline, setPipeline] = useState<Pipeline | null>(null);
  const [executions, setExecutions] = useState<Execution[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<PipelineUpdate>({});
  const [saving, setSaving] = useState(false);
  const [actionPending, setActionPending] = useState<string | null>(null);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [p, e] = await Promise.all([get_pipeline(id), list_executions({ pipeline_id: id, page_size: 10 })]);
      setPipeline(p);
      setExecutions(e.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openEdit = () => {
    if (!pipeline) return;
    setForm({ name: pipeline.name, description: pipeline.description, source_connection_string: pipeline.source_connection_string, sync_mode: pipeline.sync_mode, schedule_cron: pipeline.schedule_cron });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pipeline) return;
    setSaving(true);
    try {
      const updated = await update_pipeline(pipeline.id, form);
      setPipeline(updated);
      setModalOpen(false);
      setToast('Pipeline updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleRun = async () => {
    if (!pipeline) return;
    setActionPending('run');
    try {
      await run_pipeline(pipeline.id);
      setToast('Execution started');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionPending(null);
    }
  };
  const handlePause = async () => {
    if (!pipeline) return;
    setActionPending('pause');
    try {
      const updated = await pause_pipeline(pipeline.id);
      setPipeline(updated);
      setToast('Pipeline paused');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionPending(null);
    }
  };
  const handleResume = async () => {
    if (!pipeline) return;
    setActionPending('resume');
    try {
      const updated = await resume_pipeline(pipeline.id);
      setPipeline(updated);
      setToast('Pipeline resumed');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionPending(null);
    }
  };
  const handleDelete = async () => {
    if (!pipeline || !window.confirm(`Delete pipeline "${pipeline.name}"?`)) return;
    try {
      await delete_pipeline(pipeline.id);
      navigate('/pipelines');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="card" style={{ color: 'var(--color-error)' }}>Error: {error}</div>;
  if (!pipeline) return <div className="card">Pipeline not found</div>;
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate('/pipelines')}>← Back</button>
          <h1 className="page-title">{pipeline.name}</h1>
          <span className={`pill ${getStatusClass(pipeline.status)}`}>{pipeline.status}</span>
        </div>
        <div className="actions">
          <button className="btn btn-primary" onClick={handleRun} disabled={actionPending === 'run'}>{actionPending === 'run' ? 'Starting...' : '▶️ Run'}</button>
          {pipeline.status === 'active' && <button className="btn btn-warning" onClick={handlePause} disabled={actionPending === 'pause'}>{actionPending === 'pause' ? 'Pausing...' : '⏸️ Pause'}</button>}
          {pipeline.status === 'paused' && <button className="btn btn-success" onClick={handleResume} disabled={actionPending === 'resume'}>{actionPending === 'resume' ? 'Resuming...' : '▶️ Resume'}</button>}
          <button className="btn btn-secondary" onClick={openEdit}>✏️ Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>🗑️ Delete</button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Source Type</div><div className="detail-value">{sourceTypeLabels[pipeline.source_type] || pipeline.source_type}</div></div>
          <div className="detail-item"><div className="detail-label">Target Collection</div><div className="detail-value">{pipeline.target_collection}</div></div>
          <div className="detail-item"><div className="detail-label">Sync Mode</div><div className="detail-value">{syncModeLabels[pipeline.sync_mode] || pipeline.sync_mode}</div></div>
          <div className="detail-item"><div className="detail-label">Schedule</div><div className="detail-value">{pipeline.schedule_cron || 'Manual'}</div></div>
          <div className="detail-item"><div className="detail-label">Last Run</div><div className="detail-value">{pipeline.last_run_at ? new Date(pipeline.last_run_at).toLocaleString() : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Records Synced</div><div className="detail-value">{pipeline.records_synced.toLocaleString()}</div></div>
          <div className="detail-item"><div className="detail-label">Error Count</div><div className="detail-value" style={{ color: pipeline.error_count > 0 ? 'var(--color-error)' : 'inherit' }}>{pipeline.error_count}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(pipeline.created_at).toLocaleString()}</div></div>
        </div>
        {pipeline.description && <div style={{ marginTop: '1rem', color: 'var(--color-text-muted)' }}>{pipeline.description}</div>}
      </div>
      <div className="card">
        <h2 className="section-title">Execution History</h2>
        {executions.length === 0 ? (
          <div className="empty-state"><p>No executions yet</p></div>
        ) : (
          <div className="table-container">
            <table>
              <thead><tr><th>Execution #</th><th>Status</th><th>Started</th><th>Duration</th><th>Records Loaded</th><th>Failed</th></tr></thead>
              <tbody>
                {executions.map(exec => (
                  <tr key={exec.id} onClick={() => navigate(`/executions/${exec.id}`)} style={{ cursor: 'pointer' }}>
                    <td>{exec.execution_number}</td>
                    <td><span className={`pill ${getStatusClass(exec.status)}`}>{exec.status}</span></td>
                    <td>{new Date(exec.started_at).toLocaleString()}</td>
                    <td>{formatDuration(exec.duration_seconds)}</td>
                    <td>{exec.records_loaded.toLocaleString()}</td>
                    <td style={{ color: exec.records_failed > 0 ? 'var(--color-error)' : 'inherit' }}>{exec.records_failed}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Pipeline</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input type="text" className="form-input" value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} required maxLength={255} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} maxLength={1000} />
                </div>
                <div className="form-group">
                  <label className="form-label">Source Type</label>
                  <input type="text" className="form-input read-only" value={sourceTypeLabels[pipeline.source_type] || pipeline.source_type} readOnly />
                </div>
                <div className="form-group">
                  <label className="form-label required">Connection String</label>
                  <input type="text" className="form-input" value={form.source_connection_string || ''} onChange={e => setForm({ ...form, source_connection_string: e.target.value })} required maxLength={500} />
                </div>
                <div className="form-group">
                  <label className="form-label">Target Collection</label>
                  <input type="text" className="form-input read-only" value={pipeline.target_collection} readOnly />
                </div>
                <div className="form-group">
                  <label className="form-label required">Sync Mode</label>
                  <select className="form-select" value={form.sync_mode || ''} onChange={e => setForm({ ...form, sync_mode: e.target.value as typeof form.sync_mode })} required>
                    {SYNC_MODE_OPTIONS.map(o => <option key={o} value={o}>{syncModeLabels[o]}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Schedule (Cron)</label>
                  <input type="text" className="form-input" value={form.schedule_cron || ''} onChange={e => setForm({ ...form, schedule_cron: e.target.value })} placeholder="0 */6 * * *" maxLength={100} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
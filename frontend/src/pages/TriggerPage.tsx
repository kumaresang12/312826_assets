import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_sync_job, update_sync_job, trigger_sync_job } from '../api-client';
import { SYNC_JOB_UPDATE_STATUS_OPTIONS } from '../types';
import type { SyncJob, SyncJobUpdate, SourceSystem, SyncJobStatus, SyncJobUpdateStatus } from '../types';
export default function SyncJobDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [job, setJob] = useState<SyncJob | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<SyncJobUpdate>({});
  const [actionPending, setActionPending] = useState(false);
  const loadJob = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_sync_job(id);
      setJob(data);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadJob(); }, [id]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleEdit = async () => {
    if (!job) return;
    try {
      await update_sync_job(job.id, editForm);
      showToast('Sync job updated', 'success');
      setShowEditModal(false);
      loadJob();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleTrigger = async () => {
    if (!job || !window.confirm(`Trigger sync job "${job.name}"?`)) return;
    setActionPending(true);
    try {
      await trigger_sync_job(job.id);
      showToast('Sync job triggered', 'success');
      loadJob();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setActionPending(false);
    }
  };
  const openEditModal = () => {
    if (!job) return;
    setEditForm({ name: job.name, schedule_cron: job.schedule_cron || '', status: job.status === 'PENDING' ? 'PENDING' : undefined });
    setShowEditModal(true);
  };
  const getStatusPill = (status: SyncJobStatus) => {
    const map: Record<SyncJobStatus, string> = { PENDING: 'pill-gray', RUNNING: 'pill-blue', COMPLETED: 'pill-green', FAILED: 'pill-red', CANCELLED: 'pill-orange' };
    return <span className={`pill ${map[status]}`}>{status}</span>;
  };
  const getSourcePill = (source: SourceSystem) => {
    const map: Record<SourceSystem, string> = { SAP_ERP: 'pill-blue', WMS: 'pill-green', PIM: 'pill-purple', SUPPLIER_PORTAL: 'pill-orange', MARKETPLACE: 'pill-teal' };
    return <span className={`pill ${map[source]}`}>{source.replace('_', ' ')}</span>;
  };
  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleString();
  };
  if (loading) {
    return <div className="loading-spinner"><div className="spinner" /></div>;
  }
  if (!job) {
    return <div className="empty-state"><p>Sync job not found</p><button className="btn btn-secondary" onClick={() => navigate('/sync-jobs')}>Back to Sync Jobs</button></div>;
  }
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Sync Job: {job.job_number}</h1>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item"><span className="detail-label">Name</span><span className="detail-value">{job.name}</span></div>
            <div className="detail-item"><span className="detail-label">Job Number</span><span className="detail-value">{job.job_number}</span></div>
            <div className="detail-item"><span className="detail-label">Source System</span><span className="detail-value">{getSourcePill(job.source_system)}</span></div>
            <div className="detail-item"><span className="detail-label">Job Type</span><span className="detail-value"><span className="pill pill-gray">{job.job_type}</span></span></div>
            <div className="detail-item"><span className="detail-label">Status</span><span className="detail-value">{getStatusPill(job.status)}</span></div>
            <div className="detail-item"><span className="detail-label">Schedule (Cron)</span><span className="detail-value">{job.schedule_cron || '-'}</span></div>
            <div className="detail-item"><span className="detail-label">Last Run</span><span className="detail-value">{formatDate(job.last_run_at)}</span></div>
            <div className="detail-item"><span className="detail-label">Next Run</span><span className="detail-value">{formatDate(job.next_run_at)}</span></div>
            <div className="detail-item"><span className="detail-label">Records Processed</span><span className="detail-value">{job.records_processed.toLocaleString()}</span></div>
            <div className="detail-item"><span className="detail-label">Records Failed</span><span className="detail-value" style={{ color: job.records_failed > 0 ? 'var(--danger)' : 'inherit' }}>{job.records_failed.toLocaleString()}</span></div>
            <div className="detail-item"><span className="detail-label">Created</span><span className="detail-value">{formatDate(job.created_at)}</span></div>
            <div className="detail-item"><span className="detail-label">Updated</span><span className="detail-value">{formatDate(job.updated_at)}</span></div>
          </div>
          {job.error_message && (
            <div style={{ marginTop: '1.5rem', padding: '1rem', background: '#fef2f2', borderRadius: 'var(--radius)', border: '1px solid #fecaca' }}>
              <strong style={{ color: 'var(--danger)' }}>Error:</strong> {job.error_message}
            </div>
          )}
          <div className="detail-actions">
            <button className="btn btn-secondary" onClick={() => navigate('/sync-jobs')}>Back</button>
            <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
            <button className="btn btn-success" onClick={handleTrigger} disabled={actionPending}>{actionPending ? 'Triggering...' : 'Trigger'}</button>
          </div>
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Sync Job</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Schedule (Cron)</label>
                <input className="form-input" value={editForm.schedule_cron || ''} onChange={(e) => setEditForm({ ...editForm, schedule_cron: e.target.value })} placeholder="0 0 * * *" />
              </div>
              {job.status === 'PENDING' && (
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: (e.target.value as SyncJobUpdateStatus) || undefined })}>
                    {SYNC_JOB_UPDATE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}
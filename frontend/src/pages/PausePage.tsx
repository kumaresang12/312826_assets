import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_migration_job, pause_migration_job, resume_migration_job, rollback_migration_job, list_checkpoints } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { MigrationJobResponse, CheckpointResponse, RollbackRequest, CheckpointStatus, JobStatus } from '../types';
export default function JobDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [job, setJob] = useState<MigrationJobResponse | null>(null);
  const [checkpoints, setCheckpoints] = useState<CheckpointResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [showRollbackModal, setShowRollbackModal] = useState(false);
  const [rollbackForm, setRollbackForm] = useState<RollbackRequest>({ reason: '' });
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const [jobData, checkpointsData] = await Promise.all([
          get_migration_job(id),
          list_checkpoints({ job_id: id }),
        ]);
        setJob(jobData);
        setCheckpoints(checkpointsData.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const handlePause = async () => {
    if (!id) return;
    setActionLoading('pause');
    try {
      const updated = await pause_migration_job(id);
      setJob(updated);
      showToast('Job paused successfully', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setActionLoading(null);
    }
  };
  const handleResume = async () => {
    if (!id) return;
    setActionLoading('resume');
    try {
      const updated = await resume_migration_job(id);
      setJob(updated);
      showToast('Job resumed successfully', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setActionLoading(null);
    }
  };
  const handleRollback = async () => {
    if (!id || !rollbackForm.reason) return;
    setActionLoading('rollback');
    try {
      const updated = await rollback_migration_job(id, rollbackForm);
      setJob(updated);
      showToast('Rollback initiated successfully', 'success');
      setShowRollbackModal(false);
      setRollbackForm({ reason: '' });
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setActionLoading(null);
    }
  };
  const getStatusPillClass = (status: string): string => {
    const map: Record<string, string> = {
      queued: 'pill-gray',
      running: 'pill-indigo',
      paused: 'pill-orange',
      completed: 'pill-green',
      failed: 'pill-red',
      rolled_back: 'pill-purple',
      pending: 'pill-yellow',
      in_review: 'pill-blue',
      approved: 'pill-green',
      rejected: 'pill-red',
      auto_passed: 'pill-teal',
    };
    return map[status] || 'pill-gray';
  };
  const checkpointColumns: Column<CheckpointResponse>[] = [
    { key: 'checkpoint_number', header: 'Checkpoint ID' },
    { key: 'checkpoint_type', header: 'Type' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`pill ${getStatusPillClass(value as CheckpointStatus)}`}>{value}</span>,
    },
    { key: 'reviewed_by', header: 'Reviewed By', render: (value) => value || '-' },
    {
      key: 'reviewed_at',
      header: 'Reviewed At',
      render: (value) => (value ? new Date(value as string).toLocaleString() : '-'),
    },
  ];
  const canPause = job?.status === 'running';
  const canResume = job?.status === 'paused';
  const canRollback = ['running', 'paused', 'completed', 'failed'].includes(job?.status || '');
  if (loading) return <div className="loading">Loading job details...</div>;
  if (error) return <div className="card" style={{ color: 'var(--color-error)' }}>Error: {error}</div>;
  if (!job) return null;
  return (
    <div>
      <button className="back-link" onClick={() => navigate('/jobs')}>← Back to Jobs</button>
      <div className="detail-header">
        <div>
          <div className="detail-title">Job {job.job_number}</div>
          <div className="detail-subtitle">{job.pipeline_name}</div>
        </div>
        <div className="actions">
          {canPause && (
            <button className="btn btn-warning" onClick={handlePause} disabled={actionLoading === 'pause'}>
              {actionLoading === 'pause' ? 'Pausing...' : 'Pause'}
            </button>
          )}
          {canResume && (
            <button className="btn btn-success" onClick={handleResume} disabled={actionLoading === 'resume'}>
              {actionLoading === 'resume' ? 'Resuming...' : 'Resume'}
            </button>
          )}
          {canRollback && (
            <button className="btn btn-danger" onClick={() => setShowRollbackModal(true)}>Rollback</button>
          )}
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div>
            <div className="detail-item-label">Status</div>
            <div className="detail-item-value">
              <span className={`pill ${getStatusPillClass(job.status)}`}>{job.status}</span>
            </div>
          </div>
          <div>
            <div className="detail-item-label">Progress</div>
            <div className="detail-item-value">
              <div className="progress-container">
                <div className="progress-bar" style={{ width: '100px' }}>
                  <div className="progress-fill" style={{ width: `${job.progress_percentage}%` }} />
                </div>
                <span className="progress-text">{job.progress_percentage.toFixed(1)}%</span>
              </div>
            </div>
          </div>
          <div>
            <div className="detail-item-label">Total Records</div>
            <div className="detail-item-value">{job.total_records.toLocaleString()}</div>
          </div>
          <div>
            <div className="detail-item-label">Processed</div>
            <div className="detail-item-value">{job.processed_records.toLocaleString()}</div>
          </div>
          <div>
            <div className="detail-item-label">Failed</div>
            <div className="detail-item-value">{job.failed_records.toLocaleString()}</div>
          </div>
          <div>
            <div className="detail-item-label">Started</div>
            <div className="detail-item-value">{job.started_at ? new Date(job.started_at).toLocaleString() : '-'}</div>
          </div>
          <div>
            <div className="detail-item-label">Completed</div>
            <div className="detail-item-value">{job.completed_at ? new Date(job.completed_at).toLocaleString() : '-'}</div>
          </div>
          <div>
            <div className="detail-item-label">Created</div>
            <div className="detail-item-value">{new Date(job.created_at).toLocaleString()}</div>
          </div>
        </div>
        {job.error_log && (
          <div style={{ marginTop: '1rem' }}>
            <div className="detail-item-label">Error Log</div>
            <div className="detail-item-value" style={{ whiteSpace: 'pre-wrap', color: 'var(--color-error)' }}>{job.error_log}</div>
          </div>
        )}
      </div>
      <h2 className="section-title">Compliance Checkpoints</h2>
      <div className="card">
        <DataTable<CheckpointResponse>
          data={checkpoints}
          columns={checkpointColumns}
        />
      </div>
      {showRollbackModal && (
        <div className="modal-overlay" onClick={() => setShowRollbackModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Rollback Job</h2>
              <button className="modal-close" onClick={() => setShowRollbackModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Reason for Rollback</label>
                <textarea
                  className="form-textarea"
                  value={rollbackForm.reason}
                  onChange={(e) => setRollbackForm((f) => ({ ...f, reason: e.target.value }))}
                  placeholder="Explain why this job needs to be rolled back..."
                />
              </div>
              {checkpoints.length > 0 && (
                <div className="form-group">
                  <label className="form-label">Rollback to Checkpoint (optional)</label>
                  <select
                    className="form-select"
                    value={rollbackForm.rollback_to_checkpoint_id || ''}
                    onChange={(e) => setRollbackForm((f) => ({ ...f, rollback_to_checkpoint_id: e.target.value || undefined }))}
                  >
                    <option value="">Select checkpoint...</option>
                    {checkpoints.map((cp) => (
                      <option key={cp.id} value={cp.id}>{cp.checkpoint_number} - {cp.checkpoint_type}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowRollbackModal(false)}>Cancel</button>
              <button
                className="btn btn-danger"
                onClick={handleRollback}
                disabled={!rollbackForm.reason || actionLoading === 'rollback'}
              >
                {actionLoading === 'rollback' ? 'Rolling back...' : 'Confirm Rollback'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}
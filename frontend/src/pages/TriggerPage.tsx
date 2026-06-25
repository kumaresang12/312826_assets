import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_job, update_job, trigger_job, list_executions } from '../api-client';
import { JobResponse, JobUpdate, ExecutionResponse, JOB_STATUS_OPTIONS } from '../types';
function formatDate(dateStr: string | null): string {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleString();
}
function formatDuration(seconds: number | null): string {
  if (seconds === null) return '-';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${secs}s`;
}
function getStatusPill(status: string): string {
  const map: Record<string, string> = {
    pending: 'pill pill-yellow',
    running: 'pill pill-blue',
    completed: 'pill pill-green',
    failed: 'pill pill-red',
    cancelled: 'pill pill-gray',
  };
  return map[status] || 'pill pill-gray';
}
function getJobStatusPill(status: string): string {
  if (status === 'active') return 'pill pill-green';
  if (status === 'inactive') return 'pill pill-gray';
  return 'pill pill-red';
}
function getJobTypePill(type: string): string {
  if (type === 'ETL') return 'pill pill-blue';
  if (type === 'AGGREGATION') return 'pill pill-purple';
  return 'pill pill-green';
}
export default function JobDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [job, setJob] = useState<JobResponse | null>(null);
  const [executions, setExecutions] = useState<ExecutionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showTriggerModal, setShowTriggerModal] = useState(false);
  const [editForm, setEditForm] = useState<JobUpdate>({});
  const [triggerParams, setTriggerParams] = useState('{}');
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      setLoading(true);
      setError(null);
      try {
        const [jobData, execData] = await Promise.all([
          get_job(id),
          list_executions({ job_id: id, page_size: 10 }),
        ]);
        setJob(jobData);
        setExecutions(execData.items);
      } catch (e) {
        setError((e as Error).message);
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
    if (!job) return;
    setEditForm({
      name: job.name,
      description: job.description || '',
      schedule_cron: job.schedule_cron,
      timeout_minutes: job.timeout_minutes,
      max_retries: job.max_retries,
      parallelism: job.parallelism,
      memory_limit_gb: job.memory_limit_gb,
      status: job.status,
    });
    setShowEditModal(true);
  };
  const handleEdit = async () => {
    if (!job) return;
    setSubmitting(true);
    try {
      const updated = await update_job(job.id, editForm);
      setJob(updated);
      showToast('Job updated successfully', 'success');
      setShowEditModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleTrigger = async () => {
    if (!job) return;
    setSubmitting(true);
    try {
      const params = JSON.parse(triggerParams);
      await trigger_job(job.id, { parameters: params });
      showToast('Job triggered successfully', 'success');
      setShowTriggerModal(false);
      setTriggerParams('{}');
      const execData = await list_executions({ job_id: job.id, page_size: 10 });
      setExecutions(execData.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const columns: Column<ExecutionResponse>[] = [
    { key: 'execution_number', header: 'Execution #' },
    {
      key: 'status',
      header: 'Status',
      render: (v) => <span className={getStatusPill(String(v))}>{String(v)}</span>,
    },
    { key: 'trigger_type', header: 'Trigger' },
    { key: 'started_at', header: 'Started', render: (v) => formatDate(v as string | null) },
    { key: 'duration_seconds', header: 'Duration', render: (v) => formatDuration(v as number | null) },
    {
      key: 'records_processed',
      header: 'Records',
      render: (v) => (v !== null ? Number(v).toLocaleString() : '-'),
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button className="icon-btn" onClick={() => navigate(`/executions/${row.id}`)} title="View">👁️</button>
      ),
    },
  ];
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="empty-state text-danger">{error}</div>;
  if (!job) return <div className="empty-state">Job not found</div>;
  return (
    <div>
      <Link to="/jobs" className="back-link">← Back to Jobs</Link>
      <div className="page-header">
        <h1 className="page-title">{job.name}</h1>
        <div className="actions">
          <button className="btn btn-secondary" onClick={openEditModal}>Edit</button>
          <button className="btn btn-primary" onClick={() => setShowTriggerModal(true)}>Run Now</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div>
            <div className="detail-item">
              <div className="detail-label">Job Type</div>
              <div className="detail-value"><span className={getJobTypePill(job.job_type)}>{job.job_type}</span></div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value"><span className={getJobStatusPill(job.status)}>{job.status}</span></div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Schedule</div>
              <div className="detail-value">{job.schedule_cron}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Description</div>
              <div className="detail-value">{job.description || '-'}</div>
            </div>
          </div>
          <div>
            <div className="detail-item">
              <div className="detail-label">Timeout</div>
              <div className="detail-value">{job.timeout_minutes} minutes</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Max Retries</div>
              <div className="detail-value">{job.max_retries}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Parallelism</div>
              <div className="detail-value">{job.parallelism}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Memory Limit</div>
              <div className="detail-value">{job.memory_limit_gb} GB</div>
            </div>
          </div>
          <div>
            <div className="detail-item">
              <div className="detail-label">Last Run</div>
              <div className="detail-value">{formatDate(job.last_run_at)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Next Run</div>
              <div className="detail-value">{formatDate(job.next_run_at)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created</div>
              <div className="detail-value">{formatDate(job.created_at)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Updated</div>
              <div className="detail-value">{formatDate(job.updated_at)}</div>
            </div>
          </div>
        </div>
      </div>
      <div className="card">
        <h2 style={{ marginBottom: '1rem', fontSize: '1.125rem' }}>Recent Executions</h2>
        {executions.length === 0 ? (
          <div className="empty-state">No executions found</div>
        ) : (
          <DataTable data={executions} columns={columns} keyField="id" />
        )}
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Job</h2>
              <button className="icon-btn" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Name</label>
                <input
                  type="text"
                  value={editForm.name || ''}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea
                  value={editForm.description || ''}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Job Type</label>
                  <input type="text" value={job.job_type} disabled />
                </div>
                <div className="form-group">
                  <label>Status</label>
                  <select
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value as typeof editForm.status })}
                  >
                    {JOB_STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Schedule (Cron)</label>
                <input
                  type="text"
                  value={editForm.schedule_cron || ''}
                  onChange={(e) => setEditForm({ ...editForm, schedule_cron: e.target.value })}
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Timeout (minutes)</label>
                  <input
                    type="number"
                    value={editForm.timeout_minutes || ''}
                    onChange={(e) => setEditForm({ ...editForm, timeout_minutes: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label>Max Retries</label>
                  <input
                    type="number"
                    value={editForm.max_retries || ''}
                    onChange={(e) => setEditForm({ ...editForm, max_retries: Number(e.target.value) })}
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Parallelism</label>
                  <input
                    type="number"
                    value={editForm.parallelism || ''}
                    onChange={(e) => setEditForm({ ...editForm, parallelism: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label>Memory Limit (GB)</label>
                  <input
                    type="number"
                    value={editForm.memory_limit_gb || ''}
                    onChange={(e) => setEditForm({ ...editForm, memory_limit_gb: Number(e.target.value) })}
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>
                {submitting ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showTriggerModal && (
        <div className="modal-overlay" onClick={() => setShowTriggerModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Trigger Job</h2>
              <button className="icon-btn" onClick={() => setShowTriggerModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Runtime Parameters (JSON)</label>
                <textarea
                  value={triggerParams}
                  onChange={(e) => setTriggerParams(e.target.value)}
                  placeholder="{}"
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowTriggerModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleTrigger} disabled={submitting}>
                {submitting ? 'Triggering...' : 'Trigger Execution'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}
import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_checkpoints, list_migration_jobs, review_checkpoint } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { CheckpointResponse, CheckpointListParams, MigrationJobResponse, CheckpointReview, CheckpointStatus, CheckpointType, ReviewDecision } from '../types';
import { CHECKPOINT_TYPE_OPTIONS, CHECKPOINT_STATUS_OPTIONS, REVIEW_DECISION_OPTIONS } from '../types';
export default function CheckpointsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [checkpoints, setCheckpoints] = useState<CheckpointResponse[]>([]);
  const [jobs, setJobs] = useState<MigrationJobResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<CheckpointListParams>({
    job_id: searchParams.get('job_id') || undefined,
    checkpoint_type: (searchParams.get('checkpoint_type') as CheckpointType) || undefined,
    status: (searchParams.get('status') as CheckpointStatus) || undefined,
  });
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [selectedCheckpoint, setSelectedCheckpoint] = useState<CheckpointResponse | null>(null);
  const [reviewForm, setReviewForm] = useState<CheckpointReview>({
    decision: 'approved',
    reviewer_name: '',
    reviewer_notes: '',
  });
  const [saving, setSaving] = useState(false);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  useEffect(() => {
    const loadJobs = async () => {
      try {
        const res = await list_migration_jobs({ page_size: 100 });
        setJobs(res.items);
      } catch (e) {
        console.error('Failed to load jobs:', e);
      }
    };
    loadJobs();
  }, []);
  const loadCheckpoints = async (params: CheckpointListParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_checkpoints(params);
      setCheckpoints(res.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadCheckpoints(filters);
  }, [filters]);
  const openReviewModal = (checkpoint: CheckpointResponse) => {
    setSelectedCheckpoint(checkpoint);
    setReviewForm({ decision: 'approved', reviewer_name: '', reviewer_notes: '' });
    setShowReviewModal(true);
  };
  const handleReview = async () => {
    if (!selectedCheckpoint || !reviewForm.reviewer_name) return;
    setSaving(true);
    try {
      await review_checkpoint(selectedCheckpoint.id, reviewForm);
      showToast('Review submitted successfully', 'success');
      setShowReviewModal(false);
      setSelectedCheckpoint(null);
      loadCheckpoints(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const getStatusPillClass = (status: CheckpointStatus): string => {
    const map: Record<CheckpointStatus, string> = {
      pending: 'pill-yellow',
      in_review: 'pill-blue',
      approved: 'pill-green',
      rejected: 'pill-red',
      auto_passed: 'pill-teal',
    };
    return map[status] || 'pill-gray';
  };
  const columns: Column<CheckpointResponse>[] = [
    { key: 'checkpoint_number', header: 'Checkpoint ID' },
    { key: 'job_number', header: 'Job' },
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
  const canReview = (checkpoint: CheckpointResponse): boolean => {
    return ['pending', 'in_review'].includes(checkpoint.status);
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Compliance Checkpoints</h1>
      </div>
      <div className="card">
        <div className="filters">
          <select
            className="filter-select"
            value={filters.job_id || ''}
            onChange={(e) => setFilters((f) => ({ ...f, job_id: e.target.value || undefined }))}
          >
            <option value="">All Jobs</option>
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>{j.job_number} - {j.pipeline_name}</option>
            ))}
          </select>
          <select
            className="filter-select"
            value={filters.checkpoint_type || ''}
            onChange={(e) => setFilters((f) => ({ ...f, checkpoint_type: (e.target.value as CheckpointType) || undefined }))}
          >
            <option value="">All Types</option>
            {CHECKPOINT_TYPE_OPTIONS.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <select
            className="filter-select"
            value={filters.status || ''}
            onChange={(e) => setFilters((f) => ({ ...f, status: (e.target.value as CheckpointStatus) || undefined }))}
          >
            <option value="">All Statuses</option>
            {CHECKPOINT_STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        {loading ? (
          <div className="loading">Loading checkpoints...</div>
        ) : error ? (
          <div style={{ color: 'var(--color-error)' }}>Error: {error}</div>
        ) : (
          <DataTable<CheckpointResponse>
            data={checkpoints}
            columns={columns}
            onRowClick={(row) => navigate(`/jobs/${row.job_id}`)}
            actions={(row) => (
              <div className="actions">
                {canReview(row) && (
                  <button className="btn btn-sm btn-primary" onClick={() => openReviewModal(row)}>Review</button>
                )}
                <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/jobs/${row.job_id}`)}>View Job</button>
              </div>
            )}
          />
        )}
      </div>
      {showReviewModal && selectedCheckpoint && (
        <div className="modal-overlay" onClick={() => setShowReviewModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Review Checkpoint</h2>
              <button className="modal-close" onClick={() => setShowReviewModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div style={{ marginBottom: '1rem', padding: '0.75rem', background: 'var(--color-bg)', borderRadius: 'var(--radius-sm)' }}>
                <div style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>Checkpoint: {selectedCheckpoint.checkpoint_number}</div>
                <div style={{ fontSize: '0.875rem' }}>Type: {selectedCheckpoint.checkpoint_type}</div>
              </div>
              <div className="form-group">
                <label className="form-label required">Decision</label>
                <select
                  className="form-select"
                  value={reviewForm.decision}
                  onChange={(e) => setReviewForm((f) => ({ ...f, decision: e.target.value as ReviewDecision }))}
                >
                  {REVIEW_DECISION_OPTIONS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Reviewer Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={reviewForm.reviewer_name}
                  onChange={(e) => setReviewForm((f) => ({ ...f, reviewer_name: e.target.value }))}
                  placeholder="Enter your name"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea
                  className="form-textarea"
                  value={reviewForm.reviewer_notes || ''}
                  onChange={(e) => setReviewForm((f) => ({ ...f, reviewer_notes: e.target.value }))}
                  placeholder="Add any notes about this review..."
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowReviewModal(false)}>Cancel</button>
              <button
                className="btn btn-primary"
                onClick={handleReview}
                disabled={!reviewForm.reviewer_name || saving}
              >
                {saving ? 'Submitting...' : 'Submit Review'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}
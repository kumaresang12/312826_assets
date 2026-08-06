import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_reviews, update_review, assign_review } from '../api-client';
import type { ReviewResponse, ReviewListParams, ReviewUpdate, ReviewStatus, ReviewDecision, ReviewType } from '../types';
import { REVIEW_STATUS_OPTIONS, REVIEW_TYPE_OPTIONS, REVIEW_DECISION_OPTIONS } from '../types';
const formatDate = (dateStr: string | null) => dateStr ? new Date(dateStr).toLocaleDateString() : '-';
const getStatusPill = (status: ReviewStatus) => {
  const colors: Record<ReviewStatus, string> = { pending: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green' };
  return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
};
const getDecisionPill = (decision: ReviewDecision | null) => {
  if (!decision) return '-';
  const colors: Record<ReviewDecision, string> = { approved: 'pill-green', rejected: 'pill-red', request_info: 'pill-orange' };
  return <span className={`pill ${colors[decision]}`}>{decision.replace('_', ' ')}</span>;
};
export default function ReviewsPage() {
  const [searchParams] = useSearchParams();
  const [reviews, setReviews] = useState<ReviewResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ReviewListParams>({
    page: 1,
    page_size: 20,
    status: searchParams.get('status') as ReviewStatus || undefined,
    is_overdue: searchParams.get('is_overdue') === 'true' ? true : undefined
  });
  const [selectedReview, setSelectedReview] = useState<ReviewResponse | null>(null);
  const [showDecisionModal, setShowDecisionModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [decisionForm, setDecisionForm] = useState<ReviewUpdate>({});
  const [assignId, setAssignId] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    loadData();
  }, [filters]);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_reviews(filters);
      setReviews(res.items);
      setTotal(res.total);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const openDecision = (review: ReviewResponse) => {
    setSelectedReview(review);
    setDecisionForm({ status: review.status, decision: review.decision, decision_notes: review.decision_notes || '', denial_reason_code: review.denial_reason_code || '' });
    setShowDecisionModal(true);
  };
  const openAssign = (review: ReviewResponse) => {
    setSelectedReview(review);
    setAssignId('');
    setShowAssignModal(true);
  };
  const handleDecision = async () => {
    if (!selectedReview) return;
    setSaving(true);
    try {
      await update_review(selectedReview.id, decisionForm);
      showToast('Review updated', 'success');
      setShowDecisionModal(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleAssign = async () => {
    if (!selectedReview || !assignId) return;
    setSaving(true);
    try {
      await assign_review(selectedReview.id, assignId);
      showToast('Review assigned', 'success');
      setShowAssignModal(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const columns: Column<ReviewResponse>[] = [
    { key: 'application_id', header: 'Application', render: v => String(v).substring(0, 8) + '...' },
    { key: 'review_type', header: 'Type', render: v => <span style={{ textTransform: 'capitalize' }}>{String(v).replace('_', ' ')}</span> },
    { key: 'reviewer_name', header: 'Reviewer', render: v => v || <span style={{ color: 'var(--gray-400)' }}>Unassigned</span> },
    { key: 'status', header: 'Status', render: v => getStatusPill(v as ReviewStatus) },
    { key: 'decision', header: 'Decision', render: v => getDecisionPill(v as ReviewDecision | null) },
    { key: 'due_date', header: 'Due Date', render: v => formatDate(v as string | null) },
    { key: 'is_overdue', header: 'Overdue', render: v => v ? <span className="overdue-badge">⚠ Overdue</span> : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="btn btn-sm btn-secondary" onClick={() => openDecision(row)}>Review</button>
        {!row.reviewer_id && <button className="btn btn-sm btn-primary" onClick={() => openAssign(row)}>Assign</button>}
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Review Worklist</h1>
        <button className="btn btn-secondary" onClick={loadData}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
          Refresh
        </button>
      </div>
      <div className="card" style={{ marginBottom: '1rem' }}>
        <div className="filters-bar">
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as ReviewStatus || undefined, page: 1 })}>
              <option value="">All Statuses</option>
              {REVIEW_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Review Type</label>
            <select value={filters.review_type || ''} onChange={e => setFilters({ ...filters, review_type: e.target.value as ReviewType || undefined, page: 1 })}>
              <option value="">All Types</option>
              {REVIEW_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
            </select>
          </div>
          <div className="filter-group" style={{ alignSelf: 'flex-end' }}>
            <label className="form-checkbox">
              <input type="checkbox" checked={filters.is_overdue || false} onChange={e => setFilters({ ...filters, is_overdue: e.target.checked || undefined, page: 1 })} />
              <span>Overdue Only</span>
            </label>
          </div>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading reviews...</div>
        ) : (
          <>
            <DataTable data={reviews} columns={columns} emptyMessage="No reviews found" />
            <div className="pagination">
              <div className="pagination-info">Showing {reviews.length} of {total} reviews</div>
              <div className="pagination-buttons">
                <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={reviews.length < (filters.page_size || 20)} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showDecisionModal && selectedReview && (
        <div className="modal-overlay" onClick={() => setShowDecisionModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Review Decision</h2>
              <button className="modal-close" onClick={() => setShowDecisionModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="detail-row"><span className="detail-label">Application</span><span className="detail-value">{selectedReview.application_id}</span></div>
              <div className="detail-row"><span className="detail-label">Type</span><span className="detail-value" style={{ textTransform: 'capitalize' }}>{selectedReview.review_type.replace('_', ' ')}</span></div>
              <div className="detail-row"><span className="detail-label">Reviewer</span><span className="detail-value">{selectedReview.reviewer_name || 'Unassigned'}</span></div>
              <div style={{ marginTop: '1.5rem' }}>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-input" value={decisionForm.status || ''} onChange={e => setDecisionForm({ ...decisionForm, status: e.target.value as ReviewStatus })}>
                    {REVIEW_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Decision</label>
                  <select className="form-input" value={decisionForm.decision || ''} onChange={e => setDecisionForm({ ...decisionForm, decision: e.target.value as ReviewDecision || undefined })}>
                    <option value="">Select Decision</option>
                    {REVIEW_DECISION_OPTIONS.map(d => <option key={d} value={d}>{d.replace('_', ' ')}</option>)}
                  </select>
                </div>
                {decisionForm.decision === 'rejected' && (
                  <div className="form-group">
                    <label className="form-label">Denial Reason Code</label>
                    <input className="form-input" value={decisionForm.denial_reason_code || ''} onChange={e => setDecisionForm({ ...decisionForm, denial_reason_code: e.target.value })} placeholder="e.g., INCOME_INSUFFICIENT" />
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-input" rows={4} value={decisionForm.decision_notes || ''} onChange={e => setDecisionForm({ ...decisionForm, decision_notes: e.target.value })} placeholder="Add review notes..." />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDecisionModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleDecision} disabled={saving}>{saving ? 'Saving...' : 'Save Decision'}</button>
            </div>
          </div>
        </div>
      )}
      {showAssignModal && selectedReview && (
        <div className="modal-overlay" onClick={() => setShowAssignModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Assign Reviewer</h2>
              <button className="modal-close" onClick={() => setShowAssignModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Reviewer ID</label>
                <input className="form-input" value={assignId} onChange={e => setAssignId(e.target.value)} placeholder="Enter reviewer UUID" />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAssignModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAssign} disabled={saving || !assignId}>{saving ? 'Assigning...' : 'Assign'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}
import { useState, useEffect } from 'react';
import { list_approvals, update_approval } from '../api-client';
import type { ApprovalResponse, ApprovalUpdate, ApprovalListParams } from '../types';
import { APPROVAL_STATUS_OPTIONS, APPROVER_LEVEL_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function ApprovalsPage() {
  const [approvals, setApprovals] = useState<ApprovalResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ApprovalListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [selectedApproval, setSelectedApproval] = useState<ApprovalResponse | null>(null);
  const [decisionForm, setDecisionForm] = useState<ApprovalUpdate>({ status: 'approved', comments: '' });
  const [submitting, setSubmitting] = useState(false);

  const loadData = async (params: ApprovalListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_approvals(params);
      setApprovals(res.items);
      setTotal(res.total);
      setPage(res.page);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleDecision = async () => {
    if (!selectedApproval) return;
    setSubmitting(true);
    try {
      await update_approval(selectedApproval.id, decisionForm);
      setShowModal(false);
      setSelectedApproval(null);
      setToast('Decision recorded');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const openReview = (approval: ApprovalResponse) => {
    setSelectedApproval(approval);
    setDecisionForm({ status: 'approved', comments: '' });
    setShowModal(true);
  };

  const getStatusPill = (status: string) => {
    const map: Record<string, string> = { pending: 'pill-yellow', approved: 'pill-green', rejected: 'pill-red' };
    return <span className={`pill ${map[status] || 'pill-gray'}`}>{status}</span>;
  };

  const formatDate = (d: string | null) => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '-';

  const columns: Column<ApprovalResponse>[] = [
    { key: 'claim_number', header: 'Claim #' },
    { key: 'approver_name', header: 'Approver' },
    { key: 'approver_level', header: 'Level', render: v => <span style={{ textTransform: 'capitalize' }}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: v => getStatusPill(String(v)) },
    { key: 'decided_at', header: 'Decided', render: v => formatDate(v as string | null) },
    { key: 'created_at', header: 'Created', render: v => formatDate(String(v)) }
  ];

  const totalPages = Math.ceil(total / 20);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Approvals</h1>
      </div>
      <div className="filters">
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={e => setFilters(f => ({ ...f, status: e.target.value as ApprovalListParams['status'] || undefined, page: 1 }))}
        >
          <option value="">All Statuses</option>
          {APPROVAL_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.approver_level || ''}
          onChange={e => setFilters(f => ({ ...f, approver_level: e.target.value as ApprovalListParams['approver_level'] || undefined, page: 1 }))}
        >
          <option value="">All Levels</option>
          {APPROVER_LEVEL_OPTIONS.map(l => <option key={l} value={l}>{l}</option>)}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? <div className="loading">Loading...</div> : (
        <div className="card">
          <DataTable
            data={approvals}
            columns={columns}
            actions={(row) => row.status === 'pending' ? (
              <button className="btn btn-sm btn-primary" onClick={() => openReview(row)}>Review</button>
            ) : null}
          />
          {totalPages > 1 && (
            <div className="pagination">
              <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
              <span className="pagination-info">Page {page} of {totalPages}</span>
              <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          )}
        </div>
      )}
      {showModal && selectedApproval && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Review Approval</h2>
              <button className="icon-btn" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="detail-grid" style={{ marginBottom: '1rem' }}>
                <div className="detail-item">
                  <div className="detail-label">Claim</div>
                  <div className="detail-value">{selectedApproval.claim_number}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Approver</div>
                  <div className="detail-value">{selectedApproval.approver_name} ({selectedApproval.approver_level})</div>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Decision</label>
                <select className="form-select" value={decisionForm.status} onChange={e => setDecisionForm(f => ({ ...f, status: e.target.value as ApprovalUpdate['status'] }))}>
                  <option value="approved">Approve</option>
                  <option value="rejected">Reject</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Comments</label>
                <textarea className="form-textarea" value={decisionForm.comments} onChange={e => setDecisionForm(f => ({ ...f, comments: e.target.value }))} placeholder="Optional comments..." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleDecision} disabled={submitting}>{submitting ? 'Submitting...' : 'Submit Decision'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
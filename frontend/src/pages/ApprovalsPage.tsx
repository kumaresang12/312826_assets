import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_approvals, decide_approval } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { ApprovalResponse, ApprovalListParams, ApprovalStatus, ApprovalStage, ApprovalDecision, Decision } from '../types';
import { APPROVAL_STATUS_OPTIONS, APPROVAL_STAGE_OPTIONS, DECISION_OPTIONS } from '../types';
export default function ApprovalsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [approvals, setApprovals] = useState<ApprovalResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<ApprovalListParams>({
    status: (searchParams.get('status') as ApprovalStatus) || undefined,
    approval_stage: undefined,
    page: 1,
    page_size: 20,
  });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showDecisionModal, setShowDecisionModal] = useState(false);
  const [selectedApproval, setSelectedApproval] = useState<ApprovalResponse | null>(null);
  const [decisionForm, setDecisionForm] = useState<ApprovalDecision>({ decision: 'APPROVED', approver_name: '' });
  const [submitting, setSubmitting] = useState(false);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadApprovals = async (params: ApprovalListParams) => {
    setLoading(true);
    try {
      const res = await list_approvals(params);
      setApprovals(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadApprovals(filters);
  }, [filters]);
  const handleReviewClick = (approval: ApprovalResponse) => {
    setSelectedApproval(approval);
    setDecisionForm({ decision: 'APPROVED', approver_name: '', comments: '' });
    setShowDecisionModal(true);
  };
  const handleDecisionSubmit = async () => {
    if (!selectedApproval) return;
    setSubmitting(true);
    try {
      await decide_approval(selectedApproval.id, decisionForm);
      showToast('Decision recorded', 'success');
      setShowDecisionModal(false);
      loadApprovals(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const getStatusPill = (status: ApprovalStatus) => {
    const styles: Record<ApprovalStatus, string> = { PENDING: 'pill-yellow', APPROVED: 'pill-green', REJECTED: 'pill-red' };
    return <span className={`pill ${styles[status]}`}>{status}</span>;
  };
  const columns: Column<ApprovalResponse>[] = [
    { key: 'vendor_name', header: 'Vendor', render: (v, row) => <span className="link" onClick={() => navigate(`/vendors/${row.vendor_id}`)}>{v as string}</span> },
    { key: 'approval_stage', header: 'Stage', render: (v) => (v as string).replace(/_/g, ' ') },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as ApprovalStatus) },
    { key: 'due_date', header: 'Due Date', render: (v) => new Date(v as string).toLocaleDateString() },
    { key: 'is_overdue', header: 'Overdue', render: (v) => (v as boolean) ? <span className="overdue-badge">⚠️ Yes</span> : '-' },
    { key: 'approver_name', header: 'Approver', render: (v) => (v as string) || '-' },
    { key: 'decided_at', header: 'Decided At', render: (v) => (v as string) ? new Date(v as string).toLocaleDateString() : '-' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => row.status === 'PENDING' ? (
        <button className="btn btn-sm btn-primary" onClick={() => handleReviewClick(row)}>Review</button>
      ) : null,
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Approvals</h1>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters((prev) => ({ ...prev, status: (e.target.value || undefined) as ApprovalStatus | undefined, page: 1 }))}>
            <option value="">All Statuses</option>
            {APPROVAL_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Approval Stage</label>
          <select className="filter-select" value={filters.approval_stage || ''} onChange={(e) => setFilters((prev) => ({ ...prev, approval_stage: (e.target.value || undefined) as ApprovalStage | undefined, page: 1 }))}>
            <option value="">All Stages</option>
            {APPROVAL_STAGE_OPTIONS.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
      </div>
      <DataTable<ApprovalResponse> data={approvals} columns={columns} keyField="id" loading={loading} emptyMessage="No pending approvals." />
      {totalPages > 1 && (
        <div className="pagination">
          <div className="pagination-info">Showing {approvals.length} of {total} approvals (Page {page} of {totalPages})</div>
          <div className="pagination-buttons">
            <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setFilters((prev) => ({ ...prev, page: page - 1 }))}>Previous</button>
            <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setFilters((prev) => ({ ...prev, page: page + 1 }))}>Next</button>
          </div>
        </div>
      )}
      {showDecisionModal && selectedApproval && (
        <div className="modal-overlay" onClick={() => setShowDecisionModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Review Approval: {selectedApproval.vendor_name}</h3>
              <button className="modal-close" onClick={() => setShowDecisionModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="detail-row"><span className="detail-label">Stage</span><span className="detail-value">{selectedApproval.approval_stage.replace(/_/g, ' ')}</span></div>
              <div className="detail-row"><span className="detail-label">Due Date</span><span className="detail-value">{new Date(selectedApproval.due_date).toLocaleDateString()}</span></div>
              <div style={{ marginTop: '20px' }} className="form-grid">
                <div className="form-group">
                  <label className="form-label">Decision <span className="required">*</span></label>
                  <select className="form-select" value={decisionForm.decision} onChange={(e) => setDecisionForm({ ...decisionForm, decision: e.target.value as Decision })}>
                    {DECISION_OPTIONS.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Approver Name <span className="required">*</span></label>
                  <input type="text" className="form-input" value={decisionForm.approver_name} onChange={(e) => setDecisionForm({ ...decisionForm, approver_name: e.target.value })} />
                </div>
                <div className="form-group full-width">
                  <label className="form-label">Comments</label>
                  <textarea className="form-textarea" value={decisionForm.comments || ''} onChange={(e) => setDecisionForm({ ...decisionForm, comments: e.target.value || null })} />
                </div>
                <div className="form-group full-width">
                  <label className="form-label">Electronic Signature</label>
                  <input type="text" className="form-input" value={decisionForm.electronic_signature || ''} onChange={(e) => setDecisionForm({ ...decisionForm, electronic_signature: e.target.value })} placeholder="Digital signature token" />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDecisionModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleDecisionSubmit} disabled={submitting || !decisionForm.approver_name}>{submitting ? 'Submitting...' : 'Submit Decision'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}
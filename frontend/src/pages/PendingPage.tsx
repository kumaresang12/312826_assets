import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import type { ApprovalResponse, ApprovalActionRequest, RejectActionRequest } from '../types';
import { get_pending_approvals, approve_expense, reject_expense } from '../api-client';

export default function PendingPage() {
  const [approvals, setApprovals] = useState<ApprovalResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [selectedApproval, setSelectedApproval] = useState<ApprovalResponse | null>(null);
  const [approveComment, setApproveComment] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [processing, setProcessing] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await get_pending_approvals();
      setApprovals(data.approvals);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApproval) return;
    setProcessing(selectedApproval.id);
    try {
      const request: ApprovalActionRequest = { comment: approveComment };
      const updated = await approve_expense(selectedApproval.id, request);
      setApprovals(approvals.map(approval => approval.id === updated.id ? updated : approval));
      setShowApproveModal(false);
      setSelectedApproval(null);
      setApproveComment('');
      setToast('Expense approved successfully');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setProcessing(null);
    }
  };

  const handleReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApproval) return;
    setProcessing(selectedApproval.id);
    try {
      const request: RejectActionRequest = { reason: rejectReason };
      const updated = await reject_expense(selectedApproval.id, request);
      setApprovals(approvals.map(approval => approval.id === updated.id ? updated : approval));
      setShowRejectModal(false);
      setSelectedApproval(null);
      setRejectReason('');
      setToast('Expense rejected successfully');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setProcessing(null);
    }
  };

  const openApproveModal = (approval: ApprovalResponse) => {
    setSelectedApproval(approval);
    setShowApproveModal(true);
  };

  const openRejectModal = (approval: ApprovalResponse) => {
    setSelectedApproval(approval);
    setShowRejectModal(true);
  };

  const formatCurrency = (amount: number) => `$${amount.toFixed(2)}`;
  const formatDate = (date: string) => new Date(date).toLocaleDateString();

  const getCategoryBadge = (category: string) => (
    <span className={`category-badge category-${category}`}>
      {category.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
    </span>
  );

  const getStatusPill = (status: string) => (
    <span className={`status-pill status-${status}`}>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );

  const columns: Column<ApprovalResponse>[] = [
    { key: 'expense', header: 'Number', render: (value: any) => value?.expense_number || '' },
    { key: 'expense', header: 'Description', render: (value: any) => value?.description || '' },
    { key: 'expense', header: 'Amount', render: (value: any) => formatCurrency(value?.amount || 0) },
    { key: 'expense', header: 'Date', render: (value: any) => formatDate(value?.expense_date || '') },
    { key: 'expense', header: 'Category', render: (value: any) => getCategoryBadge(value?.category || '') },
    { key: 'status', header: 'Status', render: (value) => getStatusPill(String(value)) },
    {
      key: 'id',
      header: 'Actions',
      render: (value, row) => (
        <div className="actions">
          {row.status === 'pending' && (
            <>
              <button
                className="btn btn-success btn-sm"
                onClick={() => openApproveModal(row)}
                disabled={processing === String(value)}
              >
                {processing === String(value) ? 'Processing...' : 'Approve'}
              </button>
              <button
                className="btn btn-danger btn-sm"
                onClick={() => openRejectModal(row)}
                disabled={processing === String(value)}
              >
                {processing === String(value) ? 'Processing...' : 'Reject'}
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Pending Approvals</h1>
        <p className="page-subtitle">Review and approve expense submissions</p>
      </div>

      {error && <div className="error-message">{error}</div>}

      <DataTable
        data={approvals}
        columns={columns}
        loading={loading}
        emptyMessage="No pending approvals found."
      />

      {showApproveModal && selectedApproval && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Approve Expense</h2>
              <button className="modal-close" onClick={() => setShowApproveModal(false)}>×</button>
            </div>
            <form onSubmit={handleApprove}>
              <div className="form-group">
                <label className="form-label">Expense Details</label>
                <div>
                  <strong>{selectedApproval.expense.description}</strong><br />
                  Amount: {formatCurrency(selectedApproval.expense.amount)}<br />
                  Date: {formatDate(selectedApproval.expense.expense_date)}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Comment (Optional)</label>
                <textarea
                  className="form-textarea"
                  value={approveComment}
                  onChange={(e) => setApproveComment(e.target.value)}
                  placeholder="Add any comments about this approval..."
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowApproveModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-success">
                  Approve
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showRejectModal && selectedApproval && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Reject Expense</h2>
              <button className="modal-close" onClick={() => setShowRejectModal(false)}>×</button>
            </div>
            <form onSubmit={handleReject}>
              <div className="form-group">
                <label className="form-label">Expense Details</label>
                <div>
                  <strong>{selectedApproval.expense.description}</strong><br />
                  Amount: {formatCurrency(selectedApproval.expense.amount)}<br />
                  Date: {formatDate(selectedApproval.expense.expense_date)}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Reason for Rejection</label>
                <textarea
                  className="form-textarea"
                  required
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Please provide a reason for rejecting this expense..."
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowRejectModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-danger">
                  Reject
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast success">
          {toast}
          <button onClick={() => setToast(null)} style={{ float: 'right', background: 'none', border: 'none' }}>×</button>
        </div>
      )}
    </div>
  );
}
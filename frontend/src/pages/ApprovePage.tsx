import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { 
  ExpenseResponse, 
  ExpenseListParams,
  EXPENSE_CATEGORY_OPTIONS
} from '../types';
import { get_expenses, approve_expense, reject_expense } from '../api-client';

function ApprovePage() {
  const [expenses, setExpenses] = useState<ExpenseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ExpenseListParams>({ status: 'submitted' });
  const [processing, setProcessing] = useState<string | null>(null);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState<ExpenseResponse | null>(null);
  const [approvalComment, setApprovalComment] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [rejectionComment, setRejectionComment] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const loadExpenses = async (params: ExpenseListParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const response = await get_expenses(params);
      setExpenses(response.expenses);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExpenses(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof ExpenseListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === '' ? undefined : value
    }));
  };

  const handleApprove = (expense: ExpenseResponse) => {
    setSelectedExpense(expense);
    setShowApproveModal(true);
  };

  const handleReject = (expense: ExpenseResponse) => {
    setSelectedExpense(expense);
    setShowRejectModal(true);
  };

  const submitApproval = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExpense) return;

    setProcessing(selectedExpense.id);
    try {
      const updatedExpense = await approve_expense(selectedExpense.id, approvalComment || undefined);
      setExpenses(prev => prev.map(exp => exp.id === updatedExpense.id ? updatedExpense : exp));
      setShowApproveModal(false);
      setApprovalComment('');
      setSelectedExpense(null);
      setToast('Expense approved successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setProcessing(null);
    }
  };

  const submitRejection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExpense || !rejectionReason) return;

    setProcessing(selectedExpense.id);
    try {
      const updatedExpense = await reject_expense(
        selectedExpense.id, 
        rejectionReason, 
        rejectionComment || undefined
      );
      setExpenses(prev => prev.map(exp => exp.id === updatedExpense.id ? updatedExpense : exp));
      setShowRejectModal(false);
      setRejectionReason('');
      setRejectionComment('');
      setSelectedExpense(null);
      setToast('Expense rejected');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setProcessing(null);
    }
  };

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD'
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getStatusBadge = (status: string) => {
    return (
      <span className={`status-badge status-${status}`}>
        {status.replace('_', ' ')}
      </span>
    );
  };

  const getCategoryBadge = (category: string) => {
    return (
      <span className="category-badge">
        {category}
      </span>
    );
  };

  const columns: Column<ExpenseResponse>[] = [
    {
      key: 'employee_name',
      header: 'Employee',
      render: (value) => <span>{value || 'Unknown'}</span>
    },
    {
      key: 'reference_number',
      header: 'Reference',
      render: (value) => <span>{value || 'N/A'}</span>
    },
    {
      key: 'date',
      header: 'Date',
      render: (value) => <span>{formatDate(value as string)}</span>
    },
    {
      key: 'category',
      header: 'Category',
      render: (value) => getCategoryBadge(value as string)
    },
    {
      key: 'description',
      header: 'Description'
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (value, row) => <span>{formatCurrency(value as number, row.currency)}</span>
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => getStatusBadge(value as string)
    },
    {
      key: 'submitted_at',
      header: 'Submitted',
      render: (value) => <span>{value ? formatDate(value as string) : 'N/A'}</span>
    },
    {
      key: 'receipts',
      header: 'Receipts',
      render: (value) => {
        const receipts = value as ExpenseResponse['receipts'];
        return <span>{receipts.length > 0 ? `${receipts.length} file(s)` : 'None'}</span>;
      }
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          {row.status === 'submitted' && (
            <>
              <button
                className="btn btn-sm btn-success"
                onClick={() => handleApprove(row)}
                disabled={processing === row.id}
              >
                {processing === row.id ? 'Processing...' : 'Approve'}
              </button>
              <button
                className="btn btn-sm btn-danger"
                onClick={() => handleReject(row)}
                disabled={processing === row.id}
              >
                Reject
              </button>
            </>
          )}
          {row.status !== 'submitted' && (
            <span style={{ color: 'var(--gray-500)' }}>No actions</span>
          )}
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Expense Approvals</h1>
        <p className="page-subtitle">Review and approve team expenses</p>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-control form-select"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="submitted">Pending Approval</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="needs_info">Needs Info</option>
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Category</label>
          <select
            className="form-control form-select"
            value={filters.category || ''}
            onChange={(e) => handleFilterChange('category', e.target.value)}
          >
            <option value="">All Categories</option>
            {EXPENSE_CATEGORY_OPTIONS.map(category => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Date From</label>
          <input
            type="date"
            className="form-control"
            value={filters.date_from || ''}
            onChange={(e) => handleFilterChange('date_from', e.target.value)}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Date To</label>
          <input
            type="date"
            className="form-control"
            value={filters.date_to || ''}
            onChange={(e) => handleFilterChange('date_to', e.target.value)}
          />
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Expenses for Approval</h2>
        </div>
        <div className="card-body">
          <DataTable
            data={expenses}
            columns={columns}
            loading={loading}
            error={error}
          />
        </div>
      </div>

      {showApproveModal && selectedExpense && (
        <div className="modal-overlay" onClick={() => setShowApproveModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Approve Expense</h3>
              <button
                className="modal-close"
                onClick={() => setShowApproveModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={submitApproval}>
              <div className="modal-body">
                <div style={{ marginBottom: '1rem', padding: '1rem', backgroundColor: 'var(--gray-50)', borderRadius: 'var(--border-radius)' }}>
                  <strong>{selectedExpense.employee_name}</strong><br />
                  {getCategoryBadge(selectedExpense.category)} - {formatCurrency(selectedExpense.amount, selectedExpense.currency)}<br />
                  <small>{selectedExpense.description}</small>
                </div>
                
                <div className="form-group">
                  <label className="form-label">Approval Comment (Optional)</label>
                  <textarea
                    className="form-control"
                    rows={3}
                    value={approvalComment}
                    onChange={(e) => setApprovalComment(e.target.value)}
                    maxLength={500}
                    placeholder="Add any comments about this approval..."
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowApproveModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-success"
                  disabled={processing === selectedExpense.id}
                >
                  {processing === selectedExpense.id ? 'Approving...' : 'Approve Expense'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showRejectModal && selectedExpense && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Reject Expense</h3>
              <button
                className="modal-close"
                onClick={() => setShowRejectModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={submitRejection}>
              <div className="modal-body">
                <div style={{ marginBottom: '1rem', padding: '1rem', backgroundColor: 'var(--gray-50)', borderRadius: 'var(--border-radius)' }}>
                  <strong>{selectedExpense.employee_name}</strong><br />
                  {getCategoryBadge(selectedExpense.category)} - {formatCurrency(selectedExpense.amount, selectedExpense.currency)}<br />
                  <small>{selectedExpense.description}</small>
                </div>
                
                <div className="form-group">
                  <label className="form-label">Rejection Reason *</label>
                  <textarea
                    className="form-control"
                    rows={3}
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    maxLength={500}
                    placeholder="Explain why this expense is being rejected..."
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Additional Comment</label>
                  <textarea
                    className="form-control"
                    rows={2}
                    value={rejectionComment}
                    onChange={(e) => setRejectionComment(e.target.value)}
                    maxLength={500}
                    placeholder="Any additional feedback..."
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowRejectModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-danger"
                  disabled={processing === selectedExpense.id || !rejectionReason}
                >
                  {processing === selectedExpense.id ? 'Rejecting...' : 'Reject Expense'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}

export default ApprovePage;
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_expenses, get_categories, approve_expense, reject_expense } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ExpenseResponse, ExpenseListParams, CategoryResponse, ApprovalRequest, RejectionRequest } from '../types';
export default function ApprovePage() {
  const navigate = useNavigate();
  const [expenses, setExpenses] = useState<ExpenseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<ExpenseListParams>({ status: 'Pending Approval' });
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState<ExpenseResponse | null>(null);
  const [approveForm, setApproveForm] = useState<ApprovalRequest>({ comment: '' });
  const [rejectForm, setRejectForm] = useState<RejectionRequest>({ rejection_reason: '' });
  const [processing, setProcessing] = useState(false);
  const loadExpenses = async (params: ExpenseListParams) => {
    setLoading(true);
    try {
      const res = await get_expenses({ ...params, page, page_size: 20 });
      setExpenses(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    }
    setLoading(false);
  };
  const loadCategories = async () => {
    try {
      const res = await get_categories({ is_active: true, page_size: 100 });
      setCategories(res.items);
    } catch { /* ignore */ }
  };
  useEffect(() => { loadExpenses(filters); }, [filters, page]);
  useEffect(() => { loadCategories(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const formatCurrency = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
  const openApprove = (expense: ExpenseResponse) => {
    setSelectedExpense(expense);
    setApproveForm({ comment: '' });
    setShowApproveModal(true);
  };
  const openReject = (expense: ExpenseResponse) => {
    setSelectedExpense(expense);
    setRejectForm({ rejection_reason: '' });
    setShowRejectModal(true);
  };
  const handleApprove = async () => {
    if (!selectedExpense) return;
    setProcessing(true);
    try {
      await approve_expense(selectedExpense.id, approveForm);
      setToast({ type: 'success', message: 'Expense approved' });
      setShowApproveModal(false);
      loadExpenses(filters);
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    }
    setProcessing(false);
  };
  const handleReject = async () => {
    if (!selectedExpense || !rejectForm.rejection_reason) return;
    setProcessing(true);
    try {
      await reject_expense(selectedExpense.id, rejectForm);
      setToast({ type: 'success', message: 'Expense rejected' });
      setShowRejectModal(false);
      loadExpenses(filters);
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    }
    setProcessing(false);
  };
  const columns: Column<ExpenseResponse>[] = [
    { key: 'expense_number', header: 'Number' },
    { key: 'submitter_name', header: 'Submitter' },
    { key: 'expense_date', header: 'Date', render: (v) => formatDate(String(v)) },
    { key: 'category_name', header: 'Category' },
    { key: 'amount', header: 'Amount', render: (v) => <span className="amount">{formatCurrency(Number(v))}</span> },
    { key: 'description', header: 'Description', render: (v) => String(v).length > 30 ? String(v).substring(0, 30) + '...' : String(v) },
    { key: 'submitted_at', header: 'Submitted', render: (v) => v ? formatDate(String(v)) : '—' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" onClick={(e) => { e.stopPropagation(); navigate(`/expenses/${row.id}`); }}>👁️</button>
        <button className="btn btn-success btn-sm" onClick={(e) => { e.stopPropagation(); openApprove(row); }}>Approve</button>
        <button className="btn btn-danger btn-sm" onClick={(e) => { e.stopPropagation(); openReject(row); }}>Reject</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="topbar">
        <h1 className="page-title">Pending Approvals</h1>
      </div>
      <div className="card">
        <div className="filters">
          <div className="filter-item">
            <select className="form-select" value={filters.category_id || ''} onChange={e => setFilters({ ...filters, category_id: e.target.value || undefined })}>
              <option value="">All Categories</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="filter-item">
            <input type="date" className="form-input" value={filters.date_from || ''} onChange={e => setFilters({ ...filters, date_from: e.target.value || undefined })} placeholder="From" />
          </div>
          <div className="filter-item">
            <input type="date" className="form-input" value={filters.date_to || ''} onChange={e => setFilters({ ...filters, date_to: e.target.value || undefined })} placeholder="To" />
          </div>
          <div className="filter-item">
            <input type="text" className="form-input" placeholder="Search..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value || undefined })} />
          </div>
        </div>
        <DataTable data={expenses} columns={columns} loading={loading} emptyMessage="No pending approvals" />
        {totalPages > 1 && (
          <div className="pagination">
            <span className="pagination-info">Showing {expenses.length} of {total} expenses</span>
            <div className="pagination-btns">
              <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
              <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showApproveModal && selectedExpense && (
        <div className="modal-overlay" onClick={() => setShowApproveModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Approve Expense</h2>
              <button className="modal-close" onClick={() => setShowApproveModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem' }}>Approve expense <strong>{selectedExpense.expense_number}</strong> for <strong>{formatCurrency(selectedExpense.amount)}</strong>?</p>
              <div className="form-group">
                <label className="form-label">Comment (optional)</label>
                <textarea className="form-textarea" value={approveForm.comment || ''} onChange={e => setApproveForm({ comment: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowApproveModal(false)}>Cancel</button>
              <button className="btn btn-success" onClick={handleApprove} disabled={processing}>{processing ? 'Processing...' : 'Approve'}</button>
            </div>
          </div>
        </div>
      )}
      {showRejectModal && selectedExpense && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Reject Expense</h2>
              <button className="modal-close" onClick={() => setShowRejectModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem' }}>Reject expense <strong>{selectedExpense.expense_number}</strong> for <strong>{formatCurrency(selectedExpense.amount)}</strong>?</p>
              <div className="form-group">
                <label className="form-label">Rejection Reason *</label>
                <textarea className="form-textarea" value={rejectForm.rejection_reason} onChange={e => setRejectForm({ rejection_reason: e.target.value })} required />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowRejectModal(false)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleReject} disabled={processing || !rejectForm.rejection_reason}>{processing ? 'Processing...' : 'Reject'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type === 'error' ? 'toast-error' : 'toast-success'}`}>{toast.message}</div>}
    </div>
  );
}
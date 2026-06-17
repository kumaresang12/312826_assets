import { useState, useEffect } from 'react';
import { list_payments, update_payment } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { PaymentResponse, PaymentListParams, PaymentUpdateRequest, PaymentStatus, PaymentMethod } from '../types';
import { PAYMENT_STATUS_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types';
function formatCurrency(val: number): string {
  return '$' + val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function formatDate(val: string): string {
  return new Date(val).toLocaleDateString('en-US');
}
function getStatusPillClass(status: PaymentStatus): string {
  const map: Record<PaymentStatus, string> = { pending: 'pill-gray', processing: 'pill-blue', completed: 'pill-green', failed: 'pill-red' };
  return map[status] || 'pill-gray';
}
export default function PaymentsPage() {
  const [payments, setPayments] = useState<PaymentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<PaymentListParams>({ page: 1, page_size: 20 });
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingPayment, setEditingPayment] = useState<PaymentResponse | null>(null);
  const [editForm, setEditForm] = useState<PaymentUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadPayments = async (params: PaymentListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_payments(params);
      setPayments(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadPayments(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleFilterChange = (key: keyof PaymentListParams, value: string) => {
    if (key === 'claim_id') {
      if (debounce) clearTimeout(debounce);
      setDebounce(setTimeout(() => { setFilters(f => ({ ...f, [key]: value || undefined, page: 1 })); }, 300));
    } else {
      setFilters(f => ({ ...f, [key]: value || undefined, page: 1 }));
    }
  };
  const handleEditClick = (payment: PaymentResponse) => {
    setEditingPayment(payment);
    setEditForm({ status: payment.status, transaction_reference: payment.transaction_reference || '' });
    setShowEditModal(true);
  };
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPayment) return;
    setSubmitting(true);
    try {
      await update_payment(editingPayment.id, editForm);
      setShowEditModal(false);
      setToast('Payment updated');
      loadPayments(filters);
    } catch (err) { setToast((err as Error).message); }
    finally { setSubmitting(false); }
  };
  const columns: Column<PaymentResponse>[] = [
    { key: 'payee_name', header: 'Payee' },
    { key: 'amount', header: 'Amount', render: v => formatCurrency(v as number) },
    { key: 'payment_method', header: 'Method', render: v => <span className="pill pill-gray">{String(v).toUpperCase()}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${getStatusPillClass(v as PaymentStatus)}`}>{String(v)}</span> },
    { key: 'transaction_reference', header: 'Reference', render: v => v || '-' },
    { key: 'created_at', header: 'Created', render: v => formatDate(v as string) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="action-btn" onClick={() => handleEditClick(row)} title="Edit">✏️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Payments</h1></div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => handleFilterChange('status', e.target.value)}>
            <option value="">All</option>
            {PAYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Payment Method</label>
          <select className="filter-select" value={filters.payment_method || ''} onChange={e => handleFilterChange('payment_method', e.target.value)}>
            <option value="">All</option>
            {PAYMENT_METHOD_OPTIONS.map(m => <option key={m} value={m}>{m.toUpperCase()}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Claim ID</label>
          <input className="filter-input" placeholder="UUID..." onChange={e => handleFilterChange('claim_id', e.target.value)} />
        </div>
      </div>
      <div className="card">
        {error && <div className="error">{error}</div>}
        {loading ? <div className="loading"><div className="spinner"></div>Loading payments...</div> : (
          <>
            <DataTable data={payments} columns={columns} keyField="id" />
            {totalPages > 1 && (
              <div className="pagination">
                <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
                <span className="pagination-info">Page {filters.page} of {totalPages} ({total} total)</span>
                <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
      {showEditModal && editingPayment && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit Payment</h3><button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button></div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label required">Status</label><select className="form-select" required value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as PaymentStatus }))}>{PAYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Transaction Reference</label><input className="form-input" value={editForm.transaction_reference || ''} onChange={e => setEditForm(f => ({ ...f, transaction_reference: e.target.value }))} /></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
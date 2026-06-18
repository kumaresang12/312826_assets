import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_payments, create_payment, list_loans } from '../api-client';
import type { PaymentResponse, PaymentCreate, PaymentListParams, LoanResponse } from '../types';
import { PAYMENT_STATUS_OPTIONS, PAYMENT_MODE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatCurrency(n: number | null): string {
  if (n === null) return '-';
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);
}
export default function PaymentsPage() {
  const navigate = useNavigate();
  const [payments, setPayments] = useState<PaymentResponse[]>([]);
  const [loans, setLoans] = useState<LoanResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<PaymentListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<PaymentCreate>({ loan_id: '', amount: 0, payment_mode: 'neft', payment_date: '' });
  const loadData = async (params: PaymentListParams) => {
    setLoading(true);
    try {
      const res = await list_payments(params);
      setPayments(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadLoans = async () => {
    try {
      const res = await list_loans({ status: 'active', page_size: 100 });
      setLoans(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { loadLoans(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = () => {
    setForm({ loan_id: '', amount: 0, payment_mode: 'neft', payment_date: new Date().toISOString().split('T')[0] });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await create_payment(form);
      setToast('Payment recorded successfully');
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<PaymentResponse>[] = [
    { key: 'payment_number', header: 'Payment #' },
    { key: 'loan_number', header: 'Loan #', render: (v, row) => <span className="link" onClick={(e) => { e.stopPropagation(); navigate(`/loans/${row.loan_id}`); }}>{String(v)}</span> },
    { key: 'customer_name', header: 'Customer' },
    { key: 'amount', header: 'Amount', render: (v) => formatCurrency(v as number) },
    { key: 'payment_mode', header: 'Mode', render: (v) => <span className={`pill pill-${v}`}>{String(v).toUpperCase()}</span> },
    { key: 'payment_date', header: 'Date' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Payments</h1>
        <button className="btn btn-primary" onClick={handleCreate}>+ Record Payment</button>
      </div>
      <div className="card">
        <div className="filters">
          <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value as PaymentListParams['status'] || undefined, page: 1 })}>
            <option value="">All Status</option>
            {PAYMENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select className="filter-select" value={filters.payment_mode || ''} onChange={(e) => setFilters({ ...filters, payment_mode: e.target.value as PaymentListParams['payment_mode'] || undefined, page: 1 })}>
            <option value="">All Modes</option>
            {PAYMENT_MODE_OPTIONS.map((m) => <option key={m} value={m}>{m.toUpperCase()}</option>)}
          </select>
        </div>
        {loading ? <div className="loading">Loading...</div> : error ? <div className="error">{error}</div> : payments.length === 0 ? (
          <div className="empty-state">
            <p>No payments found.</p>
            <button className="btn btn-primary" onClick={handleCreate}>Record Payment</button>
          </div>
        ) : (
          <>
            <DataTable<PaymentResponse> data={payments} columns={columns} />
            <div className="pagination">
              <div className="pagination-info">Showing {payments.length} of {total} payments</div>
              <div className="pagination-buttons">
                <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
                <span style={{ padding: '0 1rem', lineHeight: '32px' }}>Page {filters.page} of {totalPages}</span>
                <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Record Payment</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Loan <span className="required">*</span></label>
                  <select className="form-select" required value={form.loan_id} onChange={(e) => setForm({ ...form, loan_id: e.target.value })}>
                    <option value="">Select loan...</option>
                    {loans.map((l) => <option key={l.id} value={l.id}>{l.loan_number} - {l.customer_name}</option>)}
                  </select>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Amount <span className="required">*</span></label>
                    <input type="number" className="form-input" required min={0.01} step={0.01} value={form.amount || ''} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Payment Date <span className="required">*</span></label>
                    <input type="date" className="form-input" required value={form.payment_date} onChange={(e) => setForm({ ...form, payment_date: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Payment Mode <span className="required">*</span></label>
                  <select className="form-select" required value={form.payment_mode} onChange={(e) => setForm({ ...form, payment_mode: e.target.value as PaymentCreate['payment_mode'] })}>
                    {PAYMENT_MODE_OPTIONS.map((m) => <option key={m} value={m}>{m.toUpperCase()}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Reference Number</label>
                  <input type="text" className="form-input" value={form.reference_number || ''} onChange={(e) => setForm({ ...form, reference_number: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Remarks</label>
                  <textarea className="form-textarea" value={form.remarks || ''} onChange={(e) => setForm({ ...form, remarks: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Record Payment</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
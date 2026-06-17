import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_repayments, list_loans, record_payment } from '../api-client';
import type { RepaymentResponse, RepaymentListParams, LoanResponse, RepaymentStatus, PaymentRecordRequest } from '../types';
import { REPAYMENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatDate(dateStr: string | null): string {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
function formatCurrency(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}
export default function RepaymentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [repayments, setRepayments] = useState<RepaymentResponse[]>([]);
  const [loans, setLoans] = useState<LoanResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<RepaymentListParams>({ status: searchParams.get('status') as RepaymentStatus || undefined });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedRepayment, setSelectedRepayment] = useState<RepaymentResponse | null>(null);
  const [paymentForm, setPaymentForm] = useState<PaymentRecordRequest>({ amount_paid: 0, payment_date: '', payment_reference: '' });
  const [submitting, setSubmitting] = useState(false);
  const loadData = async (p: number = page) => {
    setLoading(true);
    try {
      const res = await list_repayments({ ...filters, page: p, page_size: 20 });
      setRepayments(res.items);
      setTotalPages(res.total_pages);
      setTotal(res.total);
      setPage(res.page);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    const loadLoans = async () => {
      try {
        const res = await list_loans({ page_size: 100 });
        setLoans(res.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadLoans();
  }, []);
  useEffect(() => { loadData(1); }, [filters]);
  const openPaymentModal = (r: RepaymentResponse) => {
    setSelectedRepayment(r);
    setPaymentForm({ amount_paid: r.emi_amount - r.amount_paid, payment_date: new Date().toISOString().split('T')[0], payment_reference: '' });
    setShowPaymentModal(true);
  };
  const handleRecordPayment = async () => {
    if (!selectedRepayment) return;
    setSubmitting(true);
    try {
      await record_payment(selectedRepayment.id, paymentForm);
      setShowPaymentModal(false);
      setSelectedRepayment(null);
      setToast('Payment recorded successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const columns: Column<RepaymentResponse>[] = [
    { key: 'loan_number', header: 'Loan #' },
    { key: 'installment_number', header: 'Inst #' },
    { key: 'due_date', header: 'Due Date', render: (v) => formatDate(String(v)) },
    { key: 'emi_amount', header: 'EMI Amount', render: (v) => formatCurrency(Number(v)) },
    { key: 'amount_paid', header: 'Paid', render: (v) => formatCurrency(Number(v)) },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
  ];
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Repayments</h1>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Loan</label>
          <select className="filter-select" onChange={e => setFilters(f => ({ ...f, loan_id: e.target.value || undefined }))}>
            <option value="">All Loans</option>
            {loans.map(l => <option key={l.id} value={l.id}>{l.loan_number}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as RepaymentStatus || undefined }))}>
            <option value="">All</option>
            {REPAYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Due From</label>
          <input type="date" className="filter-input" onChange={e => setFilters(f => ({ ...f, due_date_from: e.target.value || undefined }))} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Due To</label>
          <input type="date" className="filter-input" onChange={e => setFilters(f => ({ ...f, due_date_to: e.target.value || undefined }))} />
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? <div className="loading">Loading...</div> : (
        <>
          <DataTable data={repayments} columns={columns} actions={(row) => (
            <div className="actions">
              <button className="action-btn" onClick={() => navigate(`/loans/${row.loan_id}`)} title="View Loan">👁️</button>
              {row.status !== 'paid' && <button className="action-btn" onClick={() => openPaymentModal(row)} title="Record Payment">💳</button>}
            </div>
          )} />
          <div className="pagination">
            <span className="pagination-info">Showing {repayments.length} of {total} repayments</span>
            <div className="pagination-buttons">
              <button className="btn btn-secondary btn-sm" onClick={() => loadData(page - 1)} disabled={page <= 1}>Previous</button>
              <span style={{ padding: '0 0.5rem' }}>Page {page} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" onClick={() => loadData(page + 1)} disabled={page >= totalPages}>Next</button>
            </div>
          </div>
        </>
      )}
      {showPaymentModal && selectedRepayment && (
        <div className="modal-overlay" onClick={() => setShowPaymentModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Record Payment</h2>
              <button className="modal-close" onClick={() => setShowPaymentModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem', color: 'var(--gray-600)' }}>
                Recording payment for <strong>{selectedRepayment.loan_number}</strong> - Installment #{selectedRepayment.installment_number}
              </p>
              <div className="form-group">
                <label className="form-label required">Amount Paid (₹)</label>
                <input type="number" className="form-input" value={paymentForm.amount_paid} onChange={e => setPaymentForm(f => ({ ...f, amount_paid: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Payment Date</label>
                <input type="date" className="form-input" value={paymentForm.payment_date} onChange={e => setPaymentForm(f => ({ ...f, payment_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Payment Reference</label>
                <input type="text" className="form-input" placeholder="Transaction ID / Reference Number" value={paymentForm.payment_reference} onChange={e => setPaymentForm(f => ({ ...f, payment_reference: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowPaymentModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleRecordPayment} disabled={submitting}>{submitting ? 'Processing...' : 'Record Payment'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
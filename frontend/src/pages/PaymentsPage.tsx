import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_payments, list_loan_applications, create_payment, process_payment, get_payment } from '../api-client';
import type { PaymentResponse, PaymentCreate, PaymentListParams, LoanApplicationResponse, PaymentType, PaymentStatus } from '../types';
import { PAYMENT_TYPE_OPTIONS, PAYMENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const PaymentsPage = () => {
  const [searchParams] = useSearchParams();
  const [payments, setPayments] = useState<PaymentResponse[]>([]);
  const [loans, setLoans] = useState<LoanApplicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const initialStatus = searchParams.get('status') || '';
  const [filters, setFilters] = useState<PaymentListParams>({ status: initialStatus as PaymentStatus | '' });
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<PaymentResponse | null>(null);
  const [formData, setFormData] = useState<PaymentCreate>({
    loan_application_id: '', amount: 0, due_date: '', payment_type: 'emi'
  });
  const [submitting, setSubmitting] = useState(false);
  const [processing, setProcessing] = useState<string | null>(null);
  const loadData = async (params: PaymentListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_payments({ ...params, page, page_size: 20 });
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
      const res = await list_loan_applications({ status: 'disbursed', page_size: 100 });
      setLoans(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters, page]);
  useEffect(() => {
    loadLoans();
  }, []);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_payment(formData);
      setToast({ message: 'Payment created successfully', type: 'success' });
      setShowCreateModal(false);
      setFormData({ loan_application_id: '', amount: 0, due_date: '', payment_type: 'emi' });
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };
  const handleProcess = async (id: string) => {
    if (!window.confirm('Process this payment?')) return;
    setProcessing(id);
    try {
      await process_payment(id);
      setToast({ message: 'Payment processed', type: 'success' });
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setProcessing(null);
    }
  };
  const viewDetail = async (id: string) => {
    try {
      const p = await get_payment(id);
      setSelectedPayment(p);
      setShowDetailModal(true);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const formatCurrency = (val: number) => `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const statusPill = (status: PaymentStatus) => {
    const map: Record<PaymentStatus, string> = {
      scheduled: 'pill-blue', pending: 'pill-yellow', completed: 'pill-green', failed: 'pill-red', cancelled: 'pill-gray'
    };
    return <span className={`pill ${map[status]}`}>{status}</span>;
  };
  const columns: Column<PaymentResponse>[] = [
    { key: 'payment_number', header: 'Payment #' },
    { key: 'application_number', header: 'Application #' },
    { key: 'customer_name', header: 'Customer' },
    { key: 'amount', header: 'Amount', render: (v) => formatCurrency(Number(v)) },
    { key: 'due_date', header: 'Due Date', render: (v) => formatDate(String(v)) },
    { key: 'status', header: 'Status', render: (v) => statusPill(v as PaymentStatus) },
    { key: 'is_overdue', header: 'Overdue', render: (v, row) => v ? <span className="overdue-icon" title="Overdue">⚠️</span> : row.status === 'completed' ? '✓' : '-' }
  ];
  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Payments ({total})</h2>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Payment</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={(e) => { setFilters((f) => ({ ...f, status: e.target.value as PaymentStatus | '' })); setPage(1); }}>
            <option value="">All</option>
            {PAYMENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Due Date From</label>
          <input className="input" type="date" value={filters.due_date_from || ''} onChange={(e) => { setFilters((f) => ({ ...f, due_date_from: e.target.value })); setPage(1); }} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Due Date To</label>
          <input className="input" type="date" value={filters.due_date_to || ''} onChange={(e) => { setFilters((f) => ({ ...f, due_date_to: e.target.value })); setPage(1); }} />
        </div>
      </div>
      {loading ? (
        <div className="loading"><div className="spinner"></div>Loading...</div>
      ) : error ? (
        <div className="card"><p style={{ color: 'var(--danger)' }}>Error: {error}</p></div>
      ) : (
        <>
          <DataTable
            data={payments}
            columns={columns}
            keyField="id"
            actions={(row) => (
              <>
                <button className="btn btn-icon btn-sm" title="View" onClick={() => viewDetail(row.id)}>
                  <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                </button>
                {(row.status === 'scheduled' || row.status === 'failed') && (
                  <button className="btn btn-sm btn-primary" disabled={processing === row.id} onClick={() => handleProcess(row.id)}>
                    {processing === row.id ? 'Processing...' : 'Process'}
                  </button>
                )}
              </>
            )}
          />
          {totalPages > 1 && (
            <div className="pagination">
              <span className="pagination-info">Page {page} of {totalPages}</span>
              <div className="pagination-controls">
                <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next</button>
              </div>
            </div>
          )}
        </>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add Payment</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Loan Application <span className="required">*</span></label>
                <select className="form-input" value={formData.loan_application_id} onChange={(e) => setFormData({ ...formData, loan_application_id: e.target.value })}>
                  <option value="">Select application...</option>
                  {loans.map((l) => <option key={l.id} value={l.id}>{l.application_number} - {l.customer_name}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Amount <span className="required">*</span></label>
                  <input className="form-input" type="number" step="0.01" value={formData.amount} onChange={(e) => setFormData({ ...formData, amount: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Payment Type <span className="required">*</span></label>
                  <select className="form-input" value={formData.payment_type} onChange={(e) => setFormData({ ...formData, payment_type: e.target.value as PaymentType })}>
                    {PAYMENT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date <span className="required">*</span></label>
                <input className="form-input" type="date" value={formData.due_date} onChange={(e) => setFormData({ ...formData, due_date: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Principal Amount</label>
                  <input className="form-input" type="number" step="0.01" value={formData.principal_amount || ''} onChange={(e) => setFormData({ ...formData, principal_amount: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Interest Amount</label>
                  <input className="form-input" type="number" step="0.01" value={formData.interest_amount || ''} onChange={(e) => setFormData({ ...formData, interest_amount: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting} onClick={handleCreate}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showDetailModal && selectedPayment && (
        <div className="modal-overlay" onClick={() => setShowDetailModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Payment Details</h3>
              <button className="modal-close" onClick={() => setShowDetailModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="detail-row"><span className="detail-label">Payment #</span><span className="detail-value">{selectedPayment.payment_number}</span></div>
              <div className="detail-row"><span className="detail-label">Application #</span><span className="detail-value">{selectedPayment.application_number}</span></div>
              <div className="detail-row"><span className="detail-label">Customer</span><span className="detail-value">{selectedPayment.customer_name}</span></div>
              <div className="detail-row"><span className="detail-label">Amount</span><span className="detail-value">{formatCurrency(selectedPayment.amount)}</span></div>
              <div className="detail-row"><span className="detail-label">Principal</span><span className="detail-value">{formatCurrency(selectedPayment.principal_amount)}</span></div>
              <div className="detail-row"><span className="detail-label">Interest</span><span className="detail-value">{formatCurrency(selectedPayment.interest_amount)}</span></div>
              <div className="detail-row"><span className="detail-label">Type</span><span className="detail-value">{selectedPayment.payment_type}</span></div>
              <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value">{statusPill(selectedPayment.status)}</span></div>
              <div className="detail-row"><span className="detail-label">Due Date</span><span className="detail-value">{formatDate(selectedPayment.due_date)}</span></div>
              <div className="detail-row"><span className="detail-label">Paid Date</span><span className="detail-value">{selectedPayment.paid_date ? formatDate(selectedPayment.paid_date) : '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Overdue</span><span className="detail-value">{selectedPayment.is_overdue ? 'Yes' : 'No'}</span></div>
              <div className="detail-row"><span className="detail-label">Retry Count</span><span className="detail-value">{selectedPayment.retry_count}</span></div>
              {selectedPayment.failure_reason && <div className="detail-row"><span className="detail-label">Failure Reason</span><span className="detail-value" style={{ color: 'var(--danger)' }}>{selectedPayment.failure_reason}</span></div>}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDetailModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
};
export default PaymentsPage;
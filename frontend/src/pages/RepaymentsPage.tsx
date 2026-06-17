import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_repayments, record_payment } from '../api-client';
import type { RepaymentResponse, RepaymentListParams, RecordPaymentRequest, RepaymentStatus, PaymentMethod } from '../types';
import { REPAYMENT_STATUS_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const formatDate = (d: string | null) => d ? new Date(d).toLocaleDateString('en-IN') : '-';
const formatCurrency = (n: number) => '₹' + n.toLocaleString('en-IN');
const statusPillClass = (s: string) => ({ scheduled: 'pill-blue', paid: 'pill-green', overdue: 'pill-red', partially_paid: 'pill-orange' }[s] || 'pill-gray');
export default function RepaymentsPage() {
  const [searchParams] = useSearchParams();
  const [repayments, setRepayments] = useState<RepaymentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<RepaymentListParams>({
    page: 1, page_size: 20,
    status: (searchParams.get('status') as RepaymentStatus) || undefined,
  });
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [paymentModal, setPaymentModal] = useState(false);
  const [selectedRepayment, setSelectedRepayment] = useState<RepaymentResponse | null>(null);
  const [detailModal, setDetailModal] = useState(false);
  const [paymentForm, setPaymentForm] = useState<RecordPaymentRequest>({ amount_paid: 0, payment_date: '', payment_method: 'upi' });
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const showToast = (msg: string, type: 'success' | 'error' = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const loadData = async (p: RepaymentListParams) => {
    setLoading(true);
    try {
      const res = await list_repayments(p);
      setRepayments(res.items);
      setTotal(res.total);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const handleSearch = (v: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters({ ...filters, application_id: v || undefined, page: 1 }), 400));
  };
  const openPayment = (r: RepaymentResponse) => {
    setSelectedRepayment(r);
    setPaymentForm({ amount_paid: r.total_amount - r.amount_paid, payment_date: new Date().toISOString().split('T')[0], payment_method: 'upi' });
    setPaymentModal(true);
  };
  const openDetail = (r: RepaymentResponse) => {
    setSelectedRepayment(r);
    setDetailModal(true);
  };
  const handleRecordPayment = async () => {
    if (!selectedRepayment) return;
    setSubmitting(true);
    try {
      const updated = await record_payment(selectedRepayment.id, paymentForm);
      setRepayments(repayments.map(r => r.id === updated.id ? updated : r));
      setPaymentModal(false);
      showToast('Payment recorded');
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSubmitting(false); }
  };
  const columns: Column<RepaymentResponse>[] = [
    { key: 'application_number', header: 'Application #' },
    { key: 'customer_name', header: 'Customer' },
    { key: 'emi_number', header: 'EMI #' },
    { key: 'due_date', header: 'Due Date', render: (v) => formatDate(v as string) },
    { key: 'total_amount', header: 'Total', render: (v) => formatCurrency(v as number) },
    { key: 'amount_paid', header: 'Paid', render: (v) => formatCurrency(v as number) },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${statusPillClass(v as string)}`}>{(v as string).replace('_', ' ')}</span> },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Repayments</h1>
      </div>
      <div className="card">
        <div className="filters-bar">
          <div className="filter-group">
            <span className="filter-label">Application ID</span>
            <input className="input" placeholder="Search by Application ID..." onChange={(e) => handleSearch(e.target.value)} />
          </div>
          <div className="filter-group">
            <span className="filter-label">Status</span>
            <select className="input" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value as RepaymentStatus || undefined, page: 1 })}>
              <option value="">All</option>
              {REPAYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <span className="filter-label">Due From</span>
            <input className="input input-sm" type="date" value={filters.due_date_from || ''} onChange={(e) => setFilters({ ...filters, due_date_from: e.target.value || undefined, page: 1 })} />
          </div>
          <div className="filter-group">
            <span className="filter-label">Due To</span>
            <input className="input input-sm" type="date" value={filters.due_date_to || ''} onChange={(e) => setFilters({ ...filters, due_date_to: e.target.value || undefined, page: 1 })} />
          </div>
        </div>
        {loading ? <div className="loading"><div className="spinner"></div></div> : (
          <>
            <DataTable data={repayments} columns={columns} keyField="id" actions={(row) => (
              <>
                <button className="action-btn view" title="View" onClick={() => openDetail(row)}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button>
                {row.status !== 'paid' && <button className="btn btn-primary btn-sm" onClick={() => openPayment(row)}>Record Payment</button>}
              </>
            )} />
            <div className="pagination">
              <span className="pagination-info">Showing {repayments.length} of {total}</span>
              <div className="pagination-controls">
                <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={repayments.length < (filters.page_size || 20)} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {paymentModal && selectedRepayment && (
        <div className="modal-overlay" onClick={() => setPaymentModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Record Payment</h2>
              <button className="modal-close" onClick={() => setPaymentModal(false)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem', color: 'var(--gray-600)' }}>Recording payment for EMI #{selectedRepayment.emi_number} - {formatCurrency(selectedRepayment.total_amount)} due on {formatDate(selectedRepayment.due_date)}</p>
              <div className="form-group">
                <label className="form-label">Amount Paid <span className="required">*</span></label>
                <input className="form-input" type="number" value={paymentForm.amount_paid} onChange={(e) => setPaymentForm({ ...paymentForm, amount_paid: Number(e.target.value) })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Payment Date <span className="required">*</span></label>
                  <input className="form-input" type="date" value={paymentForm.payment_date} onChange={(e) => setPaymentForm({ ...paymentForm, payment_date: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Payment Method <span className="required">*</span></label>
                  <select className="form-input" value={paymentForm.payment_method} onChange={(e) => setPaymentForm({ ...paymentForm, payment_method: e.target.value as PaymentMethod })}>
                    {PAYMENT_METHOD_OPTIONS.map(m => <option key={m} value={m}>{m.toUpperCase()}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Transaction Reference</label>
                <input className="form-input" value={paymentForm.transaction_reference || ''} onChange={(e) => setPaymentForm({ ...paymentForm, transaction_reference: e.target.value || undefined })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setPaymentModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleRecordPayment} disabled={submitting}>{submitting ? 'Recording...' : 'Record Payment'}</button>
            </div>
          </div>
        </div>
      )}
      {detailModal && selectedRepayment && (
        <div className="modal-overlay" onClick={() => setDetailModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Repayment Details</h2>
              <button className="modal-close" onClick={() => setDetailModal(false)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
            </div>
            <div className="modal-body">
              <div className="detail-grid">
                <div className="detail-item"><div className="detail-label">Application #</div><div className="detail-value">{selectedRepayment.application_number}</div></div>
                <div className="detail-item"><div className="detail-label">Customer</div><div className="detail-value">{selectedRepayment.customer_name}</div></div>
                <div className="detail-item"><div className="detail-label">EMI #</div><div className="detail-value">{selectedRepayment.emi_number}</div></div>
                <div className="detail-item"><div className="detail-label">Due Date</div><div className="detail-value">{formatDate(selectedRepayment.due_date)}</div></div>
                <div className="detail-item"><div className="detail-label">Principal</div><div className="detail-value">{formatCurrency(selectedRepayment.principal_amount)}</div></div>
                <div className="detail-item"><div className="detail-label">Interest</div><div className="detail-value">{formatCurrency(selectedRepayment.interest_amount)}</div></div>
                <div className="detail-item"><div className="detail-label">Total Amount</div><div className="detail-value">{formatCurrency(selectedRepayment.total_amount)}</div></div>
                <div className="detail-item"><div className="detail-label">Amount Paid</div><div className="detail-value">{formatCurrency(selectedRepayment.amount_paid)}</div></div>
                <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${statusPillClass(selectedRepayment.status)}`}>{selectedRepayment.status.replace('_', ' ')}</span></div></div>
                <div className="detail-item"><div className="detail-label">Payment Date</div><div className="detail-value">{formatDate(selectedRepayment.payment_date)}</div></div>
                <div className="detail-item"><div className="detail-label">Payment Method</div><div className="detail-value">{selectedRepayment.payment_method?.toUpperCase() || '-'}</div></div>
                <div className="detail-item"><div className="detail-label">Transaction Ref</div><div className="detail-value">{selectedRepayment.transaction_reference || '-'}</div></div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setDetailModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}
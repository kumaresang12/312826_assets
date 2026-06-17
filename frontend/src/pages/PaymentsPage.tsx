import { useState, useEffect } from 'react';
import { list_payments, process_payment } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { Payment, PaymentListParams, PAYMENT_STATUS_OPTIONS, PAYMENT_TYPE_OPTIONS } from '../types';
export default function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<PaymentListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [processing, setProcessing] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);
  const loadData = async (params: PaymentListParams) => {
    setLoading(true);
    try {
      const res = await list_payments(params);
      setPayments(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const handleProcess = async (id: string) => {
    setProcessing(id);
    try {
      await process_payment(id);
      loadData(filters);
      showToast('Payment processed');
    } catch (e) { showToast((e as Error).message); }
    finally { setProcessing(null); }
  };
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const formatCurrency = (val: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US');
  const getStatusPill = (status: string) => {
    const map: Record<string, string> = { scheduled: 'pill-blue', processing: 'pill-yellow', completed: 'pill-green', failed: 'pill-red', retry_pending: 'pill-orange' };
    return <span className={`pill ${map[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };
  const columns: Column<Payment>[] = [
    { key: 'payment_number', header: 'Payment #' },
    { key: 'loan_application_id', header: 'Application', render: (_, row) => row.loan_application?.application_number || '-' },
    { key: 'payment_type', header: 'Type' },
    { key: 'amount', header: 'Amount', render: (v) => formatCurrency(Number(v)) },
    { key: 'due_date', header: 'Due Date', render: (v) => formatDate(String(v)) },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(String(v)) },
    { key: 'paid_date', header: 'Paid Date', render: (v) => v ? formatDate(String(v)) : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="icon-btn" title="View" onClick={() => { setSelectedPayment(row); setShowModal(true); }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
        </button>
        {(row.status === 'scheduled' || row.status === 'retry_pending') && (
          <button className="btn btn-sm btn-success" disabled={processing === row.id} onClick={() => handleProcess(row.id)}>
            {processing === row.id ? 'Processing...' : 'Process'}
          </button>
        )}
      </div>
    )}
  ];
  return (
    <div>
      <div className="filters-bar">
        <div className="filter-group"><label>Status</label><select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as typeof filters.status || undefined, page: 1 }))}><option value="">All</option>{PAYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
        <div className="filter-group"><label>Type</label><select className="filter-select" value={filters.payment_type || ''} onChange={e => setFilters(f => ({ ...f, payment_type: e.target.value as typeof filters.payment_type || undefined, page: 1 }))}><option value="">All</option>{PAYMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div className="error-message">{error}</div> : payments.length === 0 ? (
          <div className="empty-state"><h3>No payments found</h3><p>Payments will appear here once loan applications are disbursed</p></div>
        ) : (
          <>
            <DataTable data={payments} columns={columns} keyField="id" />
            <div className="pagination">
              <span className="pagination-info">Showing {payments.length} of {total} payments</span>
              <div className="pagination-controls">
                <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
                <span style={{ padding: '0.5rem' }}>Page {filters.page} of {totalPages}</span>
                <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && selectedPayment && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Payment Details</span><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="detail-item"><label>Payment Number</label><span>{selectedPayment.payment_number}</span></div>
              <div className="detail-item"><label>Type</label><span>{selectedPayment.payment_type}</span></div>
              <div className="detail-item"><label>Amount</label><span>{formatCurrency(selectedPayment.amount)}</span></div>
              <div className="detail-item"><label>Principal</label><span>{formatCurrency(selectedPayment.principal_amount)}</span></div>
              <div className="detail-item"><label>Interest</label><span>{formatCurrency(selectedPayment.interest_amount)}</span></div>
              <div className="detail-item"><label>Due Date</label><span>{formatDate(selectedPayment.due_date)}</span></div>
              <div className="detail-item"><label>Paid Date</label><span>{selectedPayment.paid_date ? formatDate(selectedPayment.paid_date) : '-'}</span></div>
              <div className="detail-item"><label>Status</label><span>{getStatusPill(selectedPayment.status)}</span></div>
              <div className="detail-item"><label>Retry Count</label><span>{selectedPayment.retry_count}</span></div>
              {selectedPayment.failure_reason && <div className="detail-item"><label>Failure Reason</label><span style={{ color: 'var(--danger)' }}>{selectedPayment.failure_reason}</span></div>}
              {selectedPayment.transaction_reference && <div className="detail-item"><label>Transaction Ref</label><span>{selectedPayment.transaction_reference}</span></div>}
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Close</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
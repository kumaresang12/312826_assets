import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_emi_payments, record_emi_payment, list_loan_applications } from '../api-client';
import type { EMIPaymentResponse, EMIPaymentListParams, EmiStatus, RecordPaymentRequest, LoanApplicationResponse } from '../types';
import { EMI_STATUS_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types';
export default function EMIPaymentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [payments, setPayments] = useState<EMIPaymentResponse[]>([]);
  const [applications, setApplications] = useState<LoanApplicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<EMIPaymentListParams>({
    loan_application_id: searchParams.get('loan_application_id') || undefined,
    status: (searchParams.get('status') as EmiStatus) || undefined,
    due_date_from: '',
    due_date_to: '',
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<EMIPaymentResponse | null>(null);
  const [form, setForm] = useState<RecordPaymentRequest>({ amount_paid: 0, payment_date: '', payment_method: 'upi' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const loadData = async (params: EMIPaymentListParams) => {
    setLoading(true);
    try {
      const data = await list_emi_payments(params);
      setPayments(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const loadApplications = async () => {
    try {
      const data = await list_loan_applications({ page_size: 100, status: 'disbursed' });
      setApplications(data.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    loadData(filters);
    loadApplications();
  }, [filters]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleRecordPayment = (payment: EMIPaymentResponse) => {
    setSelectedPayment(payment);
    setForm({ amount_paid: payment.total_amount, payment_date: new Date().toISOString().split('T')[0], payment_method: 'upi' });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPayment) return;
    setSaving(true);
    try {
      await record_emi_payment(selectedPayment.id, form);
      setShowModal(false);
      showToast('Payment recorded', 'success');
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const formatCurrency = (amount: number | null) => {
    if (amount === null) return '-';
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
  };
  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  };
  const columns: Column<EMIPaymentResponse>[] = [
    { key: 'application_number', header: 'Application #' },
    { key: 'customer_name', header: 'Customer' },
    { key: 'emi_number', header: 'EMI #' },
    { key: 'due_date', header: 'Due Date', render: (val) => formatDate(String(val)) },
    { key: 'total_amount', header: 'Amount', render: (val) => formatCurrency(Number(val)) },
    { key: 'amount_paid', header: 'Paid', render: (val) => formatCurrency(val as number | null) },
    { key: 'status', header: 'Status', render: (val) => <span className={`pill pill-${val}`}>{String(val).replace('_', ' ')}</span> }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">EMI Payments</h1>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Loan Application</label>
          <select className="filter-select" value={filters.loan_application_id || ''} onChange={e => setFilters(prev => ({ ...prev, loan_application_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All</option>
            {applications.map(a => <option key={a.id} value={a.id}>{a.application_number} - {a.customer_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(prev => ({ ...prev, status: e.target.value as EmiStatus || undefined, page: 1 }))}>
            <option value="">All</option>
            {EMI_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Due Date From</label>
          <input type="date" className="filter-input" value={filters.due_date_from || ''} onChange={e => setFilters(prev => ({ ...prev, due_date_from: e.target.value || undefined, page: 1 }))} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Due Date To</label>
          <input type="date" className="filter-input" value={filters.due_date_to || ''} onChange={e => setFilters(prev => ({ ...prev, due_date_to: e.target.value || undefined, page: 1 }))} />
        </div>
      </div>
      {loading ? (
        <div className="loading"><div className="spinner"></div>Loading payments...</div>
      ) : (
        <>
          <DataTable
            data={payments}
            columns={columns}
            keyField="id"
            actions={(row) => (
              <div className="actions">
                <button className="action-btn" onClick={() => navigate(`/loan-applications/${row.loan_application_id}`)}>🔗</button>
                {(row.status === 'pending' || row.status === 'overdue' || row.status === 'partially_paid') && (
                  <button className="btn btn-sm btn-primary" onClick={() => handleRecordPayment(row)}>Record Payment</button>
                )}
              </div>
            )}
          />
          <div className="pagination">
            <span className="pagination-info">Showing {payments.length} of {total}</span>
            <div className="pagination-btns">
              <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters(p => ({ ...p, page: page - 1 }))}>Previous</button>
              <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setFilters(p => ({ ...p, page: page + 1 }))}>Next</button>
            </div>
          </div>
        </>
      )}
      {showModal && selectedPayment && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Record Payment - EMI #{selectedPayment.emi_number}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Amount <span className="required">*</span></label>
                  <input className="form-input" type="number" min={0} step={0.01} required value={form.amount_paid} onChange={e => setForm({ ...form, amount_paid: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Payment Date <span className="required">*</span></label>
                  <input className="form-input" type="date" required value={form.payment_date} onChange={e => setForm({ ...form, payment_date: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Payment Method <span className="required">*</span></label>
                  <select className="form-select" required value={form.payment_method} onChange={e => setForm({ ...form, payment_method: e.target.value as typeof PAYMENT_METHOD_OPTIONS[number] })}>
                    {PAYMENT_METHOD_OPTIONS.map(m => <option key={m} value={m}>{m.replace('_', ' ').toUpperCase()}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Transaction Reference</label>
                  <input className="form-input" value={form.transaction_reference || ''} onChange={e => setForm({ ...form, transaction_reference: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Recording...' : 'Record Payment'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}
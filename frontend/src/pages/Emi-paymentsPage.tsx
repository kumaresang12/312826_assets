import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { get_emi_payments, create_emi_payment, record_emi_payment, get_loan_applications } from '../api-client';
import type { EMIPaymentResponse, EMIPaymentCreate, EMIPaymentListParams, RecordPaymentRequest, LoanApplicationResponse } from '../types';
import { EMI_STATUS_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-GB');
}
function formatCurrency(amount: number): string {
  return '₹' + amount.toLocaleString('en-IN');
}
function getEmiStatusPillClass(status: string): string {
  if (status === 'scheduled') return 'pill pill-blue';
  if (status === 'paid') return 'pill pill-green';
  if (status === 'overdue') return 'pill pill-red';
  return 'pill pill-orange';
}
export default function EMIPaymentsPage() {
  const [searchParams] = useSearchParams();
  const [payments, setPayments] = useState<EMIPaymentResponse[]>([]);
  const [loans, setLoans] = useState<LoanApplicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const initialStatus = searchParams.get('status') || '';
  const [filters, setFilters] = useState<EMIPaymentListParams>({ page: 1, page_size: 20, status: initialStatus as EMIPaymentListParams['status'] || undefined });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<EMIPaymentResponse | null>(null);
  const [createForm, setCreateForm] = useState<EMIPaymentCreate>({ loan_application_id: '', emi_number: 1, due_date: '', principal_amount: 0, interest_amount: 0 });
  const [paymentForm, setPaymentForm] = useState<RecordPaymentRequest>({ amount_paid: 0, payment_date: '', payment_method: 'nach' });
  const loadPayments = async (params: EMIPaymentListParams) => {
    setLoading(true);
    try {
      const data = await get_emi_payments(params);
      setPayments(data.items);
      setTotal(data.total);
      setPage(data.page);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadLoans = async () => {
    try {
      const data = await get_loan_applications({ status: 'disbursed', page_size: 100 });
      setLoans(data.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    loadPayments(filters);
    loadLoans();
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleStatusFilter = (value: string) => {
    setFilters(f => ({ ...f, status: value === 'all' ? undefined : value as EMIPaymentListParams['status'], page: 1 }));
  };
  const handleDateFromFilter = (value: string) => {
    setFilters(f => ({ ...f, due_date_from: value || undefined, page: 1 }));
  };
  const handleDateToFilter = (value: string) => {
    setFilters(f => ({ ...f, due_date_to: value || undefined, page: 1 }));
  };
  const openCreateModal = () => {
    setCreateForm({ loan_application_id: '', emi_number: 1, due_date: '', principal_amount: 0, interest_amount: 0 });
    setShowCreateModal(true);
  };
  const openPaymentModal = (payment: EMIPaymentResponse) => {
    setSelectedPayment(payment);
    setPaymentForm({ amount_paid: payment.total_amount - payment.amount_paid, payment_date: new Date().toISOString().split('T')[0], payment_method: 'nach' });
    setShowPaymentModal(true);
  };
  const handleCreateSubmit = async () => {
    try {
      await create_emi_payment(createForm);
      setToast('EMI payment created successfully');
      setShowCreateModal(false);
      loadPayments(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleRecordPayment = async () => {
    if (!selectedPayment) return;
    try {
      await record_emi_payment(selectedPayment.id, paymentForm);
      setToast('Payment recorded successfully');
      setShowPaymentModal(false);
      loadPayments(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<EMIPaymentResponse>[] = [
    { key: 'application_number', header: 'App #' },
    { key: 'customer_name', header: 'Customer' },
    { key: 'emi_number', header: 'EMI #' },
    { key: 'due_date', header: 'Due Date', render: v => formatDate(String(v)) },
    { key: 'total_amount', header: 'Total', render: v => formatCurrency(v as number) },
    { key: 'amount_paid', header: 'Paid', render: v => formatCurrency(v as number) },
    { key: 'status', header: 'Status', render: v => <span className={getEmiStatusPillClass(String(v))}>{String(v).replace('_', ' ')}</span> }
  ];
  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">EMI Payments</h3>
          <button className="btn btn-primary" onClick={openCreateModal}>+ Add EMI</button>
        </div>
        <div className="filters-bar">
          <div className="filter-group">
            <label>Status</label>
            <select className="input" value={filters.status || 'all'} onChange={e => handleStatusFilter(e.target.value)}>
              <option value="all">All</option>
              {EMI_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label>Due From</label>
            <input type="date" className="input" onChange={e => handleDateFromFilter(e.target.value)} />
          </div>
          <div className="filter-group">
            <label>Due To</label>
            <input type="date" className="input" onChange={e => handleDateToFilter(e.target.value)} />
          </div>
        </div>
        {error && <div className="error-message">{error}</div>}
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : (
          <>
            <DataTable data={payments} columns={columns} keyField="id" actions={row => (
              <>
                {(row.status === 'scheduled' || row.status === 'overdue' || row.status === 'partially_paid') && (
                  <button className="btn btn-sm btn-success" onClick={() => openPaymentModal(row)}>Record Payment</button>
                )}
              </>
            )} />
            <div className="pagination">
              <div className="pagination-info">Showing {payments.length} of {total}</div>
              <div className="pagination-controls">
                <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
                <button className="btn btn-sm btn-secondary" disabled={payments.length < 20} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Add EMI Payment</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Loan Application <span className="required">*</span></label>
                <select className="input" value={createForm.loan_application_id} onChange={e => setCreateForm(f => ({ ...f, loan_application_id: e.target.value }))}>
                  <option value="">Select loan...</option>
                  {loans.map(l => <option key={l.id} value={l.id}>{l.application_number} - {l.customer_name}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>EMI Number <span className="required">*</span></label>
                  <input type="number" className="input" value={createForm.emi_number} onChange={e => setCreateForm(f => ({ ...f, emi_number: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label>Due Date <span className="required">*</span></label>
                  <input type="date" className="input" value={createForm.due_date} onChange={e => setCreateForm(f => ({ ...f, due_date: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Principal Amount <span className="required">*</span></label>
                  <input type="number" className="input" value={createForm.principal_amount || ''} onChange={e => setCreateForm(f => ({ ...f, principal_amount: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label>Interest Amount <span className="required">*</span></label>
                  <input type="number" className="input" value={createForm.interest_amount || ''} onChange={e => setCreateForm(f => ({ ...f, interest_amount: Number(e.target.value) }))} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateSubmit}>Create</button>
            </div>
          </div>
        </div>
      )}
      {showPaymentModal && selectedPayment && (
        <div className="modal-overlay" onClick={() => setShowPaymentModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Record Payment</h3>
              <button className="modal-close" onClick={() => setShowPaymentModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem', color: 'var(--gray-600)' }}>Recording payment for EMI #{selectedPayment.emi_number} - {selectedPayment.application_number}</p>
              <div className="form-group">
                <label>Amount Paid <span className="required">*</span></label>
                <input type="number" className="input" value={paymentForm.amount_paid || ''} onChange={e => setPaymentForm(f => ({ ...f, amount_paid: Number(e.target.value) }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Payment Date <span className="required">*</span></label>
                  <input type="date" className="input" value={paymentForm.payment_date} onChange={e => setPaymentForm(f => ({ ...f, payment_date: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label>Payment Method <span className="required">*</span></label>
                  <select className="input" value={paymentForm.payment_method} onChange={e => setPaymentForm(f => ({ ...f, payment_method: e.target.value as RecordPaymentRequest['payment_method'] }))}>
                    {PAYMENT_METHOD_OPTIONS.map(m => <option key={m} value={m}>{m.toUpperCase()}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Transaction Reference</label>
                <input type="text" className="input" value={paymentForm.transaction_reference || ''} onChange={e => setPaymentForm(f => ({ ...f, transaction_reference: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowPaymentModal(false)}>Cancel</button>
              <button className="btn btn-success" onClick={handleRecordPayment}>Record Payment</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
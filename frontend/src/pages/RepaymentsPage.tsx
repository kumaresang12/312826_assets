import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_repayments, create_repayment, delete_repayment, record_payment, list_loan_applications } from '../api-client';
import type { RepaymentResponse, RepaymentCreate, RepaymentListParams, RecordPaymentRequest, LoanApplicationResponse } from '../types';
import { REPAYMENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function RepaymentsPage() {
  const [searchParams] = useSearchParams();
  const [repayments, setRepayments] = useState<RepaymentResponse[]>([]);
  const [loans, setLoans] = useState<LoanApplicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const initialStatus = searchParams.get('status') as typeof REPAYMENT_STATUS_OPTIONS[number] | null;
  const [filters, setFilters] = useState<RepaymentListParams>({ page: 1, page_size: 20, status: initialStatus || undefined });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedRepayment, setSelectedRepayment] = useState<RepaymentResponse | null>(null);
  const [createForm, setCreateForm] = useState<RepaymentCreate>({ loan_application_id: '', emi_number: 1, emi_amount: 0, principal_component: 0, interest_component: 0, due_date: '' });
  const [paymentForm, setPaymentForm] = useState<RecordPaymentRequest>({ paid_amount: 0, paid_date: '' });
  const [actionLoading, setActionLoading] = useState(false);
  const loadData = async (params: RepaymentListParams) => {
    setLoading(true);
    try {
      const res = await list_repayments(params);
      setRepayments(res.items);
      setTotal(res.total);
      setPage(res.page);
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
  useEffect(() => { loadData(filters); loadLoans(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    setActionLoading(true);
    try {
      await create_repayment(createForm);
      setShowCreateModal(false);
      setCreateForm({ loan_application_id: '', emi_number: 1, emi_amount: 0, principal_component: 0, interest_component: 0, due_date: '' });
      setToast('Repayment created successfully');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
    finally { setActionLoading(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this repayment?')) return;
    try {
      await delete_repayment(id);
      setToast('Repayment deleted successfully');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const openPaymentModal = (r: RepaymentResponse) => {
    setSelectedRepayment(r);
    setPaymentForm({ paid_amount: r.emi_amount, paid_date: new Date().toISOString().split('T')[0] });
    setShowPaymentModal(true);
  };
  const handleRecordPayment = async () => {
    if (!selectedRepayment) return;
    setActionLoading(true);
    try {
      await record_payment(selectedRepayment.id, paymentForm);
      setShowPaymentModal(false);
      setSelectedRepayment(null);
      setToast('Payment recorded successfully');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
    finally { setActionLoading(false); }
  };
  const formatCurrency = (amount: number) => `₹${amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  const getStatusPillClass = (status: string) => {
    switch (status) {
      case 'scheduled': return 'pill pill-gray';
      case 'paid': return 'pill pill-green';
      case 'overdue': return 'pill pill-red';
      case 'partially_paid': return 'pill pill-orange';
      default: return 'pill pill-gray';
    }
  };
  const columns: Column<RepaymentResponse>[] = [
    { key: 'application_number', header: 'Application #' },
    { key: 'customer_name', header: 'Customer' },
    { key: 'emi_number', header: 'EMI #' },
    { key: 'emi_amount', header: 'EMI Amount', render: (v) => formatCurrency(v as number) },
    { key: 'due_date', header: 'Due Date', render: (v) => formatDate(v as string) },
    { key: 'status', header: 'Status', render: (v) => <span className={getStatusPillClass(v as string)}>{(v as string).replace('_', ' ')}</span> },
    { key: 'is_overdue', header: 'Overdue', render: (v) => v ? <span className="pill pill-red">Yes</span> : <span className="pill pill-gray">No</span> },
  ];
  const canRecordPayment = (r: RepaymentResponse) => ['scheduled', 'overdue', 'partially_paid'].includes(r.status);
  const canDelete = (r: RepaymentResponse) => r.status === 'scheduled';
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Repayments</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Repayment</button>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="filters-bar">
        <select className="filter-select" value={filters.loan_application_id || ''} onChange={(e) => setFilters((f) => ({ ...f, loan_application_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Loans</option>
          {loans.map((l) => <option key={l.id} value={l.id}>{l.application_number} - {l.customer_name}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as typeof REPAYMENT_STATUS_OPTIONS[number] || undefined, page: 1 }))}>
          <option value="">All Status</option>
          {REPAYMENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <input type="date" className="filter-input" value={filters.due_date_from || ''} onChange={(e) => setFilters((f) => ({ ...f, due_date_from: e.target.value || undefined, page: 1 }))} placeholder="From date" />
        <input type="date" className="filter-input" value={filters.due_date_to || ''} onChange={(e) => setFilters((f) => ({ ...f, due_date_to: e.target.value || undefined, page: 1 }))} placeholder="To date" />
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable
            data={repayments}
            columns={columns}
            actions={(row) => (
              <>
                {canRecordPayment(row) && <button className="btn btn-sm btn-success" onClick={() => openPaymentModal(row)}>Record Payment</button>}
                {canDelete(row) && <button className="btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>}
              </>
            )}
          />
        )}
        {!loading && (
          <div className="pagination">
            <div className="pagination-info">Showing {repayments.length} of {total} repayments</div>
            <div className="pagination-buttons">
              <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>Previous</button>
              <button className="btn btn-secondary btn-sm" disabled={page * 20 >= total} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Repayment</h2>
              <button className="btn-icon" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Loan Application <span className="required">*</span></label>
                <select className="form-select" value={createForm.loan_application_id} onChange={(e) => setCreateForm({ ...createForm, loan_application_id: e.target.value })}>
                  <option value="">Select loan...</option>
                  {loans.map((l) => <option key={l.id} value={l.id}>{l.application_number} - {l.customer_name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">EMI Number <span className="required">*</span></label>
                <input type="number" className="form-input" value={createForm.emi_number} onChange={(e) => setCreateForm({ ...createForm, emi_number: Number(e.target.value) })} min={1} />
              </div>
              <div className="form-group">
                <label className="form-label">EMI Amount <span className="required">*</span></label>
                <input type="number" className="form-input" value={createForm.emi_amount || ''} onChange={(e) => setCreateForm({ ...createForm, emi_amount: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Principal Component <span className="required">*</span></label>
                <input type="number" className="form-input" value={createForm.principal_component || ''} onChange={(e) => setCreateForm({ ...createForm, principal_component: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Interest Component <span className="required">*</span></label>
                <input type="number" className="form-input" value={createForm.interest_component || ''} onChange={(e) => setCreateForm({ ...createForm, interest_component: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date <span className="required">*</span></label>
                <input type="date" className="form-input" value={createForm.due_date} onChange={(e) => setCreateForm({ ...createForm, due_date: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={actionLoading}>{actionLoading ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showPaymentModal && selectedRepayment && (
        <div className="modal-overlay" onClick={() => setShowPaymentModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Record Payment</h2>
              <button className="btn-icon" onClick={() => setShowPaymentModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem', color: 'var(--gray-600)' }}>Recording payment for EMI #{selectedRepayment.emi_number} - {selectedRepayment.application_number}</p>
              <div className="form-group">
                <label className="form-label">Paid Amount <span className="required">*</span></label>
                <input type="number" className="form-input" value={paymentForm.paid_amount || ''} onChange={(e) => setPaymentForm({ ...paymentForm, paid_amount: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Paid Date <span className="required">*</span></label>
                <input type="date" className="form-input" value={paymentForm.paid_date} onChange={(e) => setPaymentForm({ ...paymentForm, paid_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Payment Reference</label>
                <input className="form-input" value={paymentForm.payment_reference || ''} onChange={(e) => setPaymentForm({ ...paymentForm, payment_reference: e.target.value || undefined })} placeholder="Transaction ID, Check #, etc." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowPaymentModal(false)}>Cancel</button>
              <button className="btn btn-success" onClick={handleRecordPayment} disabled={actionLoading}>{actionLoading ? 'Recording...' : 'Record Payment'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
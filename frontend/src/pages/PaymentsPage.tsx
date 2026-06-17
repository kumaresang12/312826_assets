import { useState, useEffect } from 'react';
import { list_payments, create_payment, update_payment, delete_payment, process_payment, list_loan_applications } from '../api-client';
import type { PaymentResponse, PaymentCreate, PaymentUpdate, PaymentListParams, LoanApplicationResponse, PaymentStatus, PaymentType } from '../types';
import { PAYMENT_STATUS_OPTIONS, PAYMENT_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatCurrency(n: number): string {
  return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function formatDate(d: string): string {
  return new Date(d).toLocaleDateString('en-US');
}
function getPaymentStatusPill(status: string) {
  const map: Record<string, string> = { scheduled: 'pill-blue', processing: 'pill-yellow', completed: 'pill-green', failed: 'pill-red', retry_pending: 'pill-orange' };
  return <span className={`pill ${map[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
}
function getPaymentTypePill(type: string) {
  const map: Record<string, string> = { emi: 'pill-blue', prepayment: 'pill-green', penalty: 'pill-red', disbursement: 'pill-purple' };
  return <span className={`pill ${map[type] || 'pill-gray'}`}>{type}</span>;
}
export default function PaymentsPage() {
  const [payments, setPayments] = useState<PaymentResponse[]>([]);
  const [applications, setApplications] = useState<LoanApplicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<PaymentListParams>({ page: 1, page_size: 20 });
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<PaymentResponse | null>(null);
  const [form, setForm] = useState<PaymentCreate>({ loan_application_id: '', payment_type: 'emi', amount: 0, due_date: '' });
  const [saving, setSaving] = useState(false);
  const [processing, setProcessing] = useState<string | null>(null);
  const loadData = async (p: PaymentListParams) => {
    setLoading(true);
    try {
      const [res, apps] = await Promise.all([
        list_payments(p),
        list_loan_applications({ status: 'disbursed', page_size: 100 })
      ]);
      setPayments(res.items);
      setTotalPages(res.total_pages);
      setTotal(res.total);
      setApplications(apps.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openCreate = () => {
    setEditItem(null);
    setForm({ loan_application_id: applications[0]?.id || '', payment_type: 'emi', amount: 0, due_date: '' });
    setShowModal(true);
  };
  const openEdit = (p: PaymentResponse) => {
    setEditItem(p);
    setForm({ loan_application_id: p.loan_application_id, payment_type: p.payment_type, amount: p.amount, principal_amount: p.principal_amount, interest_amount: p.interest_amount, due_date: p.due_date });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const upd: PaymentUpdate = { amount: form.amount, principal_amount: form.principal_amount, interest_amount: form.interest_amount, due_date: form.due_date };
        await update_payment(editItem.id, upd);
        setToast({ msg: 'Payment updated', type: 'success' });
      } else {
        await create_payment(form);
        setToast({ msg: 'Payment created', type: 'success' });
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (p: PaymentResponse) => {
    if (!window.confirm('Are you sure you want to delete this payment?')) return;
    try {
      await delete_payment(p.id);
      setToast({ msg: 'Payment deleted', type: 'success' });
      loadData(filters);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    }
  };
  const handleProcess = async (p: PaymentResponse) => {
    if (!window.confirm('Process this payment now?')) return;
    setProcessing(p.id);
    try {
      await process_payment(p.id);
      setToast({ msg: 'Payment processed', type: 'success' });
      loadData(filters);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setProcessing(null);
    }
  };
  const columns: Column<PaymentResponse>[] = [
    { key: 'payment_number', header: 'Payment #' },
    { key: 'application_number', header: 'Application #' },
    { key: 'borrower_name', header: 'Borrower' },
    { key: 'payment_type', header: 'Type', render: v => getPaymentTypePill(String(v)) },
    { key: 'amount', header: 'Amount', render: v => formatCurrency(Number(v)) },
    { key: 'due_date', header: 'Due Date', render: v => formatDate(String(v)) },
    { key: 'status', header: 'Status', render: v => getPaymentStatusPill(String(v)) },
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        {r.status === 'scheduled' && <button className="icon-btn" onClick={() => openEdit(r)} title="Edit">✏️</button>}
        {r.status === 'scheduled' && <button className="icon-btn danger" onClick={() => handleDelete(r)} title="Delete">🗑️</button>}
        {(r.status === 'scheduled' || r.status === 'retry_pending') && (
          <button className="btn btn-sm btn-primary" onClick={() => handleProcess(r)} disabled={processing === r.id}>
            {processing === r.id ? '...' : 'Process'}
          </button>
        )}
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Payments</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Payment</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Application</label>
          <select className="filter-select" onChange={e => setFilters(f => ({ ...f, loan_application_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All</option>
            {applications.map(a => <option key={a.id} value={a.id}>{a.application_number}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" onChange={e => setFilters(f => ({ ...f, status: e.target.value as PaymentStatus || undefined, page: 1 }))}>
            <option value="">All</option>
            {PAYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select className="filter-select" onChange={e => setFilters(f => ({ ...f, payment_type: e.target.value as PaymentType || undefined, page: 1 }))}>
            <option value="">All</option>
            {PAYMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Due From</label>
          <input type="date" className="filter-input" onChange={e => setFilters(f => ({ ...f, due_date_from: e.target.value || undefined, page: 1 }))} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Due To</label>
          <input type="date" className="filter-input" onChange={e => setFilters(f => ({ ...f, due_date_to: e.target.value || undefined, page: 1 }))} />
        </div>
      </div>
      {loading ? (
        <div className="loading"><div className="spinner"></div></div>
      ) : error ? (
        <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>
      ) : (
        <>
          <DataTable data={payments} columns={columns} rowClassName={r => r.is_overdue ? 'overdue' : ''} />
          <div className="pagination">
            <span className="pagination-info">Showing {payments.length} of {total} payments</span>
            <div className="pagination-btns">
              <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
              <span style={{ padding: '8px 12px' }}>Page {filters.page} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        </>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Payment' : 'Add Payment'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              {!editItem && (
                <div className="form-group">
                  <label className="form-label required">Loan Application</label>
                  <select className="form-select" value={form.loan_application_id} onChange={e => setForm(f => ({ ...f, loan_application_id: e.target.value }))}>
                    <option value="">Select application</option>
                    {applications.map(a => <option key={a.id} value={a.id}>{a.application_number} - {a.borrower_name}</option>)}
                  </select>
                </div>
              )}
              {!editItem && (
                <div className="form-group">
                  <label className="form-label required">Payment Type</label>
                  <select className="form-select" value={form.payment_type} onChange={e => setForm(f => ({ ...f, payment_type: e.target.value as PaymentType }))}>
                    {PAYMENT_TYPE_OPTIONS.filter(t => t !== 'disbursement').map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label required">Amount</label>
                <input type="number" step="0.01" className="form-input" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: Number(e.target.value) }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Principal Amount</label>
                  <input type="number" step="0.01" className="form-input" value={form.principal_amount || ''} onChange={e => setForm(f => ({ ...f, principal_amount: e.target.value ? Number(e.target.value) : undefined }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Interest Amount</label>
                  <input type="number" step="0.01" className="form-input" value={form.interest_amount || ''} onChange={e => setForm(f => ({ ...f, interest_amount: e.target.value ? Number(e.target.value) : undefined }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Due Date</label>
                <input type="date" className="form-input" value={form.due_date} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}
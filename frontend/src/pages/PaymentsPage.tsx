import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_payments, create_payment, update_payment, reconcile_payment, list_claims } from '../api-client';
import type { PaymentResponse, PaymentCreate, PaymentUpdate, PaymentListParams, PaymentType, PaymentStatus, PaymentMethod, ClaimResponse } from '../types';
import { PAYMENT_TYPE_OPTIONS, PAYMENT_STATUS_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types';
const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US');
const formatCurrency = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
export default function PaymentsPage() {
  const navigate = useNavigate();
  const [payments, setPayments] = useState<PaymentResponse[]>([]);
  const [claims, setClaims] = useState<ClaimResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<PaymentListParams>({ page: 1, page_size: 20 });
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editPayment, setEditPayment] = useState<PaymentResponse | null>(null);
  const [form, setForm] = useState<PaymentCreate>({ claim_id: '', payment_type: 'insurance', amount: 0, payment_date: '' });
  const [editForm, setEditForm] = useState<PaymentUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [reconciling, setReconciling] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const loadData = useCallback(async (params: PaymentListParams) => {
    setLoading(true);
    try {
      const res = await list_payments(params);
      setPayments(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setLoading(false);
    }
  }, []);
  const loadClaims = async () => {
    try {
      const res = await list_claims({ page_size: 100 });
      setClaims(res.items);
    } catch (e) { console.error(e); }
  };
  useEffect(() => { loadData(filters); }, [filters, loadData]);
  useEffect(() => { loadClaims(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 5000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (value: string) => {
    setSearchInput(value);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => { setFilters(f => ({ ...f, search: value || undefined, page: 1 })); }, 300));
  };
  const openCreateModal = () => {
    setEditPayment(null);
    setForm({ claim_id: '', payment_type: 'insurance', amount: 0, payment_date: new Date().toISOString().split('T')[0] });
    setModalOpen(true);
  };
  const openEditModal = (p: PaymentResponse) => {
    setEditPayment(p);
    setEditForm({ amount: p.amount, payment_date: p.payment_date, payment_method: p.payment_method, check_number: p.check_number, notes: p.notes, status: p.status });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editPayment) {
        const updated = await update_payment(editPayment.id, editForm);
        setPayments(ps => ps.map(p => p.id === updated.id ? updated : p));
        setToast({ type: 'success', message: 'Payment updated successfully' });
      } else {
        await create_payment(form);
        loadData(filters);
        setToast({ type: 'success', message: 'Payment recorded successfully' });
      }
      setModalOpen(false);
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSubmitting(false);
    }
  };
  const handleReconcile = async (id: string) => {
    if (!window.confirm('Mark this payment as reconciled?')) return;
    setReconciling(id);
    try {
      const updated = await reconcile_payment(id);
      setPayments(ps => ps.map(p => p.id === updated.id ? updated : p));
      setToast({ type: 'success', message: 'Payment reconciled' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setReconciling(null);
    }
  };
  const getStatusPill = (status: PaymentStatus) => {
    const map: Record<string, string> = { pending: 'pill-warning', posted: 'pill-blue', reconciled: 'pill-success', disputed: 'pill-danger' };
    return <span className={`pill ${map[status] || 'pill-gray'}`}>{status}</span>;
  };
  const columns: Column<PaymentResponse>[] = [
    { key: 'payment_reference', header: 'Reference #' },
    { key: 'claim_number', header: 'Claim #', render: (v, r) => <span className="link" onClick={() => navigate(`/claims/${r.claim_id}`)}>{v}</span> },
    { key: 'payment_type', header: 'Type', render: v => (v as string).charAt(0).toUpperCase() + (v as string).slice(1) },
    { key: 'amount', header: 'Amount', render: v => <span className="amount amount-positive">{formatCurrency(v as number)}</span> },
    { key: 'payment_date', header: 'Date', render: v => formatDate(v as string) },
    { key: 'payment_method', header: 'Method', render: v => v ? (v as string).replace('_', ' ').toUpperCase() : '—' },
    { key: 'status', header: 'Status', render: v => getStatusPill(v as PaymentStatus) },
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div className="table-actions">
        <button className="btn btn-sm btn-icon" onClick={() => openEditModal(r)}>✏️</button>
        {r.status !== 'reconciled' && <button className="btn btn-sm btn-success" onClick={() => handleReconcile(r.id)} disabled={reconciling === r.id}>{reconciling === r.id ? '...' : 'Reconcile'}</button>}
      </div>
    )}
  ];
  return (
    <div>
      {toast && <div className="toast-container"><div className={`toast toast-${toast.type}`}>{toast.message}</div></div>}
      <div className="page-header">
        <h2 className="page-title">Payments</h2>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Record Payment</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="input input-search" placeholder="Reference or claim #..." value={searchInput} onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select className="select" value={filters.payment_type || ''} onChange={e => setFilters(f => ({ ...f, payment_type: e.target.value as PaymentType || undefined, page: 1 }))}>
            <option value="">All</option>
            {PAYMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as PaymentStatus || undefined, page: 1 }))}>
            <option value="">All</option>
            {PAYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">From Date</label>
          <input type="date" className="input" value={filters.date_from || ''} onChange={e => setFilters(f => ({ ...f, date_from: e.target.value || undefined, page: 1 }))} />
        </div>
        <div className="filter-group">
          <label className="filter-label">To Date</label>
          <input type="date" className="input" value={filters.date_to || ''} onChange={e => setFilters(f => ({ ...f, date_to: e.target.value || undefined, page: 1 }))} />
        </div>
      </div>
      <div className="card">
        <DataTable data={payments} columns={columns} loading={loading} emptyMessage="No payments found" />
        {!loading && totalPages > 1 && (
          <div className="pagination">
            <div className="pagination-info">Showing {payments.length} of {total} payments</div>
            <div className="pagination-controls">
              <button className="btn btn-sm btn-secondary" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <span style={{ padding: '0 12px' }}>Page {page} of {totalPages}</span>
              <button className="btn btn-sm btn-secondary" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">{editPayment ? 'Edit Payment' : 'Record Payment'}</h3><button className="modal-close" onClick={() => setModalOpen(false)}>×</button></div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {!editPayment && (
                  <div className="form-group">
                    <label className="form-label">Claim <span className="required">*</span></label>
                    <select className="form-select" required value={form.claim_id} onChange={e => setForm({ ...form, claim_id: e.target.value })}>
                      <option value="">Select claim...</option>
                      {claims.map(c => <option key={c.id} value={c.id}>{c.claim_number} - {c.patient_name}</option>)}
                    </select>
                  </div>
                )}
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Payment Type <span className="required">*</span></label>
                    {editPayment ? (
                      <input type="text" className="form-input" disabled value={editPayment.payment_type} />
                    ) : (
                      <select className="form-select" required value={form.payment_type} onChange={e => setForm({ ...form, payment_type: e.target.value as PaymentType })}>
                        {PAYMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
                      </select>
                    )}
                  </div>
                  <div className="form-group">
                    <label className="form-label">Amount <span className="required">*</span></label>
                    <input type="number" className="form-input" required min={0} step="0.01" value={editPayment ? editForm.amount : form.amount} onChange={e => editPayment ? setEditForm({ ...editForm, amount: Number(e.target.value) }) : setForm({ ...form, amount: Number(e.target.value) })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Payment Date <span className="required">*</span></label>
                    <input type="date" className="form-input" required value={editPayment ? editForm.payment_date : form.payment_date} onChange={e => editPayment ? setEditForm({ ...editForm, payment_date: e.target.value }) : setForm({ ...form, payment_date: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Method</label>
                    <select className="form-select" value={editPayment ? editForm.payment_method || '' : form.payment_method || ''} onChange={e => editPayment ? setEditForm({ ...editForm, payment_method: e.target.value as PaymentMethod || undefined }) : setForm({ ...form, payment_method: e.target.value as PaymentMethod || undefined })}>
                      <option value="">Select...</option>
                      {PAYMENT_METHOD_OPTIONS.map(m => <option key={m} value={m}>{m.replace('_', ' ').toUpperCase()}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Check Number</label>
                  <input type="text" className="form-input" value={editPayment ? editForm.check_number || '' : form.check_number || ''} onChange={e => editPayment ? setEditForm({ ...editForm, check_number: e.target.value }) : setForm({ ...form, check_number: e.target.value })} />
                </div>
                {editPayment && (
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as PaymentStatus || undefined })}>
                      {PAYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
                    </select>
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={editPayment ? editForm.notes || '' : form.notes || ''} onChange={e => editPayment ? setEditForm({ ...editForm, notes: e.target.value }) : setForm({ ...form, notes: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? <span className="loading-spinner" /> : editPayment ? 'Update' : 'Record Payment'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
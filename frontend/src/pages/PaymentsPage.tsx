import { useState, useEffect } from 'react';
import { list_payments, list_claims, create_payment, update_payment } from '../api-client';
import type { PaymentResponse, PaymentCreate, PaymentUpdate, PaymentListParams, ClaimResponse } from '../types';
import { PAYMENT_STATUS_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function PaymentsPage() {
  const [data, setData] = useState<PaymentResponse[]>([]);
  const [approvedClaims, setApprovedClaims] = useState<ClaimResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<PaymentListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<PaymentResponse | null>(null);
  const [form, setForm] = useState<PaymentCreate>({ claim_id: '', amount: 0, payment_method: 'ach', payee_name: '' });
  const [editForm, setEditForm] = useState<PaymentUpdate>({});
  const [toast, setToast] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'error'>('success');
  const [saving, setSaving] = useState(false);
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { loadApprovedClaims(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const loadData = async () => {
    setLoading(true);
    try { const res = await list_payments(filters); setData(res.items); setTotal(res.total); }
    catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  const loadApprovedClaims = async () => {
    try { const res = await list_claims({ status: 'approved', page_size: 100 }); setApprovedClaims(res.items); }
    catch (e) { console.error(e); }
  };
  const showToast = (msg: string, type: 'success' | 'error' = 'success') => { setToast(msg); setToastType(type); };
  const handleCreate = () => {
    setEditItem(null);
    setForm({ claim_id: '', amount: 0, payment_method: 'ach', payee_name: '' });
    setShowModal(true);
  };
  const handleEdit = (item: PaymentResponse) => {
    setEditItem(item);
    setEditForm({ status: item.status, transaction_reference: item.transaction_reference || '', notes: item.notes });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editItem) {
        await update_payment(editItem.id, editForm);
        showToast('Payment updated');
      } else {
        await create_payment(form);
        showToast('Payment created');
      }
      setShowModal(false);
      loadData();
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const handleInlineStatusUpdate = async (item: PaymentResponse, newStatus: PaymentUpdate['status']) => {
    try {
      await update_payment(item.id, { status: newStatus });
      showToast('Status updated');
      loadData();
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const formatDate = (d: string | null) => d ? new Date(d).toLocaleDateString('en-US') : '-';
  const formatCurrency = (v: number) => `$${v.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
  const getStatusPill = (s: string) => {
    const c: Record<string, string> = { pending: 'pill-yellow', processing: 'pill-blue', completed: 'pill-green', failed: 'pill-red' };
    return <span className={`pill ${c[s] || 'pill-gray'}`}>{s}</span>;
  };
  const getMethodDisplay = (m: string) => {
    const d: Record<string, string> = { ach: 'ACH', eft: 'EFT', wire: 'Wire Transfer', check: 'Check' };
    return d[m] || m;
  };
  const columns: Column<PaymentResponse>[] = [
    { key: 'payment_number', header: 'Payment #' },
    { key: 'claim_number', header: 'Claim #' },
    { key: 'payee_name', header: 'Payee' },
    { key: 'amount', header: 'Amount', render: (v) => <span className="amount">{formatCurrency(v as number)}</span> },
    { key: 'payment_method', header: 'Method', render: (v) => getMethodDisplay(v as string) },
    { key: 'status', header: 'Status', render: (v, row) => (
      <select value={v as string} onChange={e => handleInlineStatusUpdate(row, e.target.value as PaymentUpdate['status'])} onClick={e => e.stopPropagation()} style={{ padding: '0.25rem', borderRadius: '4px', border: '1px solid var(--border-color)' }}>
        {PAYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
      </select>
    )},
    { key: 'payment_date', header: 'Date', render: (v) => formatDate(v as string | null) },
  ];
  const totalPages = Math.ceil(total / (filters.page_size || 20));
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Payments</h1>
        <button className="btn btn-primary" onClick={handleCreate}>+ New Payment</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as PaymentListParams['status'] || undefined, page: 1 }))}>
            <option value="">All</option>
            {PAYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Method</label>
          <select value={filters.payment_method || ''} onChange={e => setFilters(f => ({ ...f, payment_method: e.target.value as PaymentListParams['payment_method'] || undefined, page: 1 }))}>
            <option value="">All</option>
            {PAYMENT_METHOD_OPTIONS.map(m => <option key={m} value={m}>{getMethodDisplay(m)}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">From</label>
          <input type="date" value={filters.date_from || ''} onChange={e => setFilters(f => ({ ...f, date_from: e.target.value || undefined, page: 1 }))} />
        </div>
        <div className="filter-group">
          <label className="filter-label">To</label>
          <input type="date" value={filters.date_to || ''} onChange={e => setFilters(f => ({ ...f, date_to: e.target.value || undefined, page: 1 }))} />
        </div>
      </div>
      <div className="card">
        <DataTable
          data={data}
          columns={columns}
          loading={loading}
          emptyMessage="No payments found"
          actions={(row) => (
            <div className="actions">
              <button className="icon-btn" title="Edit" onClick={() => handleEdit(row)}>✏️</button>
            </div>
          )}
        />
        {total > 0 && (
          <div className="pagination">
            <span className="pagination-info">Showing {((filters.page || 1) - 1) * (filters.page_size || 20) + 1} - {Math.min((filters.page || 1) * (filters.page_size || 20), total)} of {total}</span>
            <div className="pagination-controls">
              <button className="btn btn-secondary btn-sm" disabled={(filters.page || 1) <= 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
              <button className="btn btn-secondary btn-sm" disabled={(filters.page || 1) >= totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Payment' : 'New Payment'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form className="modal-body" onSubmit={handleSubmit}>
              {!editItem ? (
                <>
                  <div className="form-group">
                    <label className="form-label">Claim <span className="required">*</span></label>
                    <select className="form-input" required value={form.claim_id} onChange={e => { const c = approvedClaims.find(x => x.id === e.target.value); setForm(f => ({ ...f, claim_id: e.target.value, amount: c?.approved_amount || 0, payee_name: c?.provider_name || '' })); }}>
                      <option value="">Select approved claim...</option>
                      {approvedClaims.map(c => <option key={c.id} value={c.id}>{c.claim_number} - {c.policyholder_name} (${c.approved_amount?.toFixed(2)})</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Amount <span className="required">*</span></label>
                    <input className="form-input" type="number" step="0.01" min="0.01" required value={form.amount} onChange={e => setForm(f => ({ ...f, amount: Number(e.target.value) }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Payment Method <span className="required">*</span></label>
                    <select className="form-input" required value={form.payment_method} onChange={e => setForm(f => ({ ...f, payment_method: e.target.value as PaymentCreate['payment_method'] }))}>
                      {PAYMENT_METHOD_OPTIONS.map(m => <option key={m} value={m}>{getMethodDisplay(m)}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Payee Name <span className="required">*</span></label>
                    <input className="form-input" required value={form.payee_name} onChange={e => setForm(f => ({ ...f, payee_name: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Account Last 4</label>
                    <input className="form-input" maxLength={4} value={form.payee_account_last4 || ''} onChange={e => setForm(f => ({ ...f, payee_account_last4: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Notes</label>
                    <textarea className="form-input" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
                  </div>
                </>
              ) : (
                <>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-input" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as PaymentUpdate['status'] }))}>
                      {PAYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Transaction Reference</label>
                    <input className="form-input" value={editForm.transaction_reference || ''} onChange={e => setEditForm(f => ({ ...f, transaction_reference: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Notes</label>
                    <textarea className="form-input" value={editForm.notes || ''} onChange={e => setEditForm(f => ({ ...f, notes: e.target.value }))} />
                  </div>
                </>
              )}
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toastType}`}>{toast}</div>}
    </div>
  );
}
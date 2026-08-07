import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_payments, create_payment, update_payment, delete_payment, reconcile_payment, list_tenants, list_invoices } from '../api-client';
import type { PaymentResponse, PaymentCreate, PaymentUpdate, ReconciliationRequest, PaymentListParams, TenantResponse, InvoiceResponse } from '../types';
import { PAYMENT_METHOD_OPTIONS, RECONCILIATION_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function PaymentsPage() {
  const navigate = useNavigate();
  const [payments, setPayments] = useState<PaymentResponse[]>([]);
  const [tenants, setTenants] = useState<TenantResponse[]>([]);
  const [invoices, setInvoices] = useState<InvoiceResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<PaymentListParams>({ page: 1, page_size: 20 });
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [createModal, setCreateModal] = useState(false);
  const [editModal, setEditModal] = useState<PaymentResponse | null>(null);
  const [reconcileModal, setReconcileModal] = useState<PaymentResponse | null>(null);
  const [form, setForm] = useState<PaymentCreate>({ payment_reference: '', tenant_id: '', payment_date: '', payment_amount: 0, payment_method: 'BANK_TRANSFER' });
  const [reconcileForm, setReconcileForm] = useState<ReconciliationRequest>({ invoice_id: '', allocated_amount: 0 });
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const load = async () => {
      try {
        const [t, i] = await Promise.all([list_tenants({ page_size: 100 }), list_invoices({ page_size: 100 })]);
        setTenants(t.items);
        setInvoices(i.items);
      } catch {}
    };
    load();
  }, []);
  useEffect(() => { loadData(); }, [filters]);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_payments(filters);
      setPayments(res.items);
      setTotal(res.total);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  const showToast = (msg: string, type: 'success' | 'error') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const formatCurrency = (n: number) => `$${n.toFixed(2)}`;
  const formatDate = (d: string) => { const dt = new Date(d + 'T00:00:00'); return `${(dt.getMonth() + 1).toString().padStart(2, '0')}/${dt.getDate().toString().padStart(2, '0')}/${dt.getFullYear()}`; };
  const statusPill = (s: string) => {
    const colors: Record<string, string> = { RECEIVED: 'gray', MATCHING: 'blue', MATCHED: 'cyan', RECONCILED: 'green', UNMATCHED: 'yellow', EXCEPTION: 'red' };
    return <span className={`pill pill-${colors[s] || 'gray'}`}>{s}</span>;
  };
  const columns: Column<PaymentResponse>[] = [
    { key: 'payment_reference', header: 'Reference' },
    { key: 'tenant_name', header: 'Tenant' },
    { key: 'payment_date', header: 'Date', render: v => formatDate(v as string) },
    { key: 'payment_amount', header: 'Amount', render: v => formatCurrency(v as number) },
    { key: 'payment_method', header: 'Method' },
    { key: 'reconciliation_status', header: 'Status', render: v => statusPill(v as string) },
    { key: 'matched_amount', header: 'Matched', render: v => formatCurrency(v as number) },
    { key: 'unmatched_amount', header: 'Unmatched', render: v => formatCurrency(v as number) },
  ];
  const handleCreate = async () => {
    if (!form.payment_reference || !form.tenant_id || !form.payment_date || !form.payment_amount) return;
    setSubmitting(true);
    try {
      await create_payment(form);
      setCreateModal(false);
      setForm({ payment_reference: '', tenant_id: '', payment_date: '', payment_amount: 0, payment_method: 'BANK_TRANSFER' });
      showToast('Payment created', 'success');
      loadData();
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSubmitting(false); }
  };
  const handleUpdate = async () => {
    if (!editModal) return;
    setSubmitting(true);
    try {
      const upd: PaymentUpdate = { payment_reference: form.payment_reference, payment_date: form.payment_date, payment_amount: form.payment_amount, payment_method: form.payment_method, bank_reference: form.bank_reference, notes: form.notes };
      await update_payment(editModal.id, upd);
      setEditModal(null);
      showToast('Payment updated', 'success');
      loadData();
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (p: PaymentResponse) => {
    if (p.reconciliation_status !== 'RECEIVED') { showToast('Only RECEIVED payments can be deleted', 'error'); return; }
    if (!window.confirm(`Delete payment ${p.payment_reference}?`)) return;
    try {
      await delete_payment(p.id);
      showToast('Payment deleted', 'success');
      loadData();
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const openEdit = (p: PaymentResponse) => {
    if (p.reconciliation_status !== 'RECEIVED') { showToast('Only RECEIVED payments can be edited', 'error'); return; }
    setForm({ payment_reference: p.payment_reference, tenant_id: p.tenant_id, payment_date: p.payment_date, payment_amount: p.payment_amount, payment_method: p.payment_method, bank_reference: p.bank_reference, notes: p.notes });
    setEditModal(p);
  };
  const openReconcile = (p: PaymentResponse) => {
    if (p.reconciliation_status === 'RECONCILED') { showToast('Payment already reconciled', 'error'); return; }
    setReconcileForm({ invoice_id: '', allocated_amount: p.unmatched_amount });
    setReconcileModal(p);
  };
  const handleReconcile = async () => {
    if (!reconcileModal || !reconcileForm.invoice_id || !reconcileForm.allocated_amount) return;
    setSubmitting(true);
    try {
      await reconcile_payment(reconcileModal.id, reconcileForm);
      setReconcileModal(null);
      showToast('Payment reconciled', 'success');
      loadData();
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSubmitting(false); }
  };
  const filteredInvoices = reconcileModal ? invoices.filter(i => i.tenant_id === reconcileModal.tenant_id && i.outstanding_amount > 0) : [];
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Payments</h1><button className="btn btn-primary" onClick={() => { setForm({ payment_reference: '', tenant_id: '', payment_date: '', payment_amount: 0, payment_method: 'BANK_TRANSFER' }); setCreateModal(true); }}>+ Add Payment</button></div>
      <div className="card">
        <div className="filters">
          <div className="filter-group"><label className="filter-label">Search</label><input placeholder="Reference..." value={filters.search ?? ''} onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })} /></div>
          <div className="filter-group"><label className="filter-label">Tenant</label><select value={filters.tenant_id ?? ''} onChange={e => setFilters({ ...filters, tenant_id: e.target.value || undefined, page: 1 })}><option value="">All</option>{tenants.map(t => <option key={t.id} value={t.id}>{t.legal_name}</option>)}</select></div>
          <div className="filter-group"><label className="filter-label">Status</label><select value={filters.reconciliation_status ?? ''} onChange={e => setFilters({ ...filters, reconciliation_status: e.target.value as PaymentListParams['reconciliation_status'] || undefined, page: 1 })}><option value="">All</option>{RECONCILIATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
          <div className="filter-group"><label className="filter-label">Date From</label><input type="date" value={filters.payment_date_from ?? ''} onChange={e => setFilters({ ...filters, payment_date_from: e.target.value || undefined, page: 1 })} /></div>
          <div className="filter-group"><label className="filter-label">Date To</label><input type="date" value={filters.payment_date_to ?? ''} onChange={e => setFilters({ ...filters, payment_date_to: e.target.value || undefined, page: 1 })} /></div>
        </div>
        <DataTable data={payments} columns={columns} loading={loading} onRowClick={p => navigate(`/payments/${p.id}`)} emptyMessage="No payments found." actions={p => (<><button className="btn btn-icon" onClick={() => openEdit(p)} disabled={p.reconciliation_status !== 'RECEIVED'}>✏️</button><button className="btn btn-icon" onClick={() => handleDelete(p)} disabled={p.reconciliation_status !== 'RECEIVED'}>🗑️</button><button className="btn btn-sm btn-primary" onClick={() => openReconcile(p)} disabled={p.reconciliation_status === 'RECONCILED'}>Reconcile</button></>)} />
        <div className="pagination">
          <div className="pagination-info">Showing {payments.length} of {total}</div>
          <div className="pagination-controls">
            <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page ?? 1) - 1 })}>Previous</button>
            <button className="btn btn-secondary btn-sm" disabled={payments.length < (filters.page_size ?? 20)} onClick={() => setFilters({ ...filters, page: (filters.page ?? 1) + 1 })}>Next</button>
          </div>
        </div>
      </div>
      {(createModal || editModal) && (
        <div className="modal-overlay" onClick={() => { setCreateModal(false); setEditModal(null); }}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">{editModal ? 'Edit Payment' : 'Create Payment'}</span><button className="btn btn-icon" onClick={() => { setCreateModal(false); setEditModal(null); }}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Payment Reference <span className="required">*</span></label><input className="form-input" value={form.payment_reference} onChange={e => setForm({ ...form, payment_reference: e.target.value })} /></div>
              {!editModal && <div className="form-group"><label className="form-label">Tenant <span className="required">*</span></label><select className="form-input" value={form.tenant_id} onChange={e => setForm({ ...form, tenant_id: e.target.value })}><option value="">Select tenant</option>{tenants.map(t => <option key={t.id} value={t.id}>{t.legal_name}</option>)}</select></div>}
              <div className="form-group"><label className="form-label">Payment Date <span className="required">*</span></label><input type="date" className="form-input" value={form.payment_date} onChange={e => setForm({ ...form, payment_date: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Payment Amount <span className="required">*</span></label><input type="number" step="0.01" className="form-input" value={form.payment_amount} onChange={e => setForm({ ...form, payment_amount: Number(e.target.value) })} /></div>
              <div className="form-group"><label className="form-label">Payment Method</label><select className="form-input" value={form.payment_method} onChange={e => setForm({ ...form, payment_method: e.target.value as PaymentCreate['payment_method'] })}>{PAYMENT_METHOD_OPTIONS.map(m => <option key={m} value={m}>{m.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Bank Reference</label><input className="form-input" value={form.bank_reference ?? ''} onChange={e => setForm({ ...form, bank_reference: e.target.value || null })} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-input" value={form.notes ?? ''} onChange={e => setForm({ ...form, notes: e.target.value || null })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => { setCreateModal(false); setEditModal(null); }}>Cancel</button><button className="btn btn-primary" onClick={editModal ? handleUpdate : handleCreate} disabled={submitting || !form.payment_reference || (!editModal && !form.tenant_id) || !form.payment_date || !form.payment_amount}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {reconcileModal && (
        <div className="modal-overlay" onClick={() => setReconcileModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Reconcile Payment</span><button className="btn btn-icon" onClick={() => setReconcileModal(null)}>✕</button></div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem', color: 'var(--color-gray-600)' }}>Payment: {reconcileModal.payment_reference} — Unmatched: {formatCurrency(reconcileModal.unmatched_amount)}</p>
              <div className="form-group"><label className="form-label">Invoice <span className="required">*</span></label><select className="form-input" value={reconcileForm.invoice_id} onChange={e => setReconcileForm({ ...reconcileForm, invoice_id: e.target.value })}><option value="">Select invoice</option>{filteredInvoices.map(i => <option key={i.id} value={i.id}>{i.invoice_number} (Outstanding: {formatCurrency(i.outstanding_amount)})</option>)}</select></div>
              <div className="form-group"><label className="form-label">Allocated Amount <span className="required">*</span></label><input type="number" step="0.01" className="form-input" value={reconcileForm.allocated_amount} onChange={e => setReconcileForm({ ...reconcileForm, allocated_amount: Number(e.target.value) })} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-input" value={reconcileForm.notes ?? ''} onChange={e => setReconcileForm({ ...reconcileForm, notes: e.target.value || null })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setReconcileModal(null)}>Cancel</button><button className="btn btn-primary" onClick={handleReconcile} disabled={submitting || !reconcileForm.invoice_id || !reconcileForm.allocated_amount}>{submitting ? 'Reconciling...' : 'Reconcile'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}
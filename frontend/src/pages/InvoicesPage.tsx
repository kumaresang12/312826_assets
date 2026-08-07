import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_invoices, create_invoice, update_invoice, delete_invoice, list_tenants } from '../api-client';
import type { InvoiceResponse, InvoiceCreate, InvoiceUpdate, InvoiceListParams, TenantResponse } from '../types';
import { INVOICE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function InvoicesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [invoices, setInvoices] = useState<InvoiceResponse[]>([]);
  const [tenants, setTenants] = useState<TenantResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<InvoiceListParams>({ page: 1, page_size: 20, status: searchParams.get('status') as InvoiceListParams['status'] || undefined });
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [createModal, setCreateModal] = useState(false);
  const [editModal, setEditModal] = useState<InvoiceResponse | null>(null);
  const [form, setForm] = useState<InvoiceCreate>({ tenant_id: '', billing_period_start: '', billing_period_end: '' });
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const load = async () => { try { const res = await list_tenants({ page_size: 100 }); setTenants(res.items); } catch {} };
    load();
  }, []);
  useEffect(() => { loadData(); }, [filters]);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_invoices(filters);
      setInvoices(res.items);
      setTotal(res.total);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  const showToast = (msg: string, type: 'success' | 'error') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const formatCurrency = (n: number) => `$${n.toFixed(2)}`;
  const formatDate = (d: string) => { const dt = new Date(d + 'T00:00:00'); return `${(dt.getMonth() + 1).toString().padStart(2, '0')}/${dt.getDate().toString().padStart(2, '0')}/${dt.getFullYear()}`; };
  const statusPill = (s: string) => {
    const colors: Record<string, string> = { DRAFT: 'gray', SUBMITTED: 'blue', APPROVED: 'cyan', ISSUED: 'green', PARTIALLY_PAID: 'yellow', PAID: 'green', CANCELLED: 'red' };
    return <span className={`pill pill-${colors[s] || 'gray'}`}>{s}</span>;
  };
  const columns: Column<InvoiceResponse>[] = [
    { key: 'invoice_number', header: 'Invoice #' },
    { key: 'tenant_name', header: 'Tenant' },
    { key: 'billing_period_start', header: 'Period Start', render: v => formatDate(v as string) },
    { key: 'billing_period_end', header: 'Period End', render: v => formatDate(v as string) },
    { key: 'total_amount', header: 'Total', render: v => formatCurrency(v as number) },
    { key: 'paid_amount', header: 'Paid', render: v => formatCurrency(v as number) },
    { key: 'outstanding_amount', header: 'Outstanding', render: v => formatCurrency(v as number) },
    { key: 'status', header: 'Status', render: (v, row) => <>{statusPill(v as string)}{row.is_overdue && <span className="overdue-badge">Overdue</span>}</> },
  ];
  const handleCreate = async () => {
    if (!form.tenant_id || !form.billing_period_start || !form.billing_period_end) return;
    setSubmitting(true);
    try {
      await create_invoice(form);
      setCreateModal(false);
      setForm({ tenant_id: '', billing_period_start: '', billing_period_end: '' });
      showToast('Invoice created', 'success');
      loadData();
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSubmitting(false); }
  };
  const handleUpdate = async () => {
    if (!editModal) return;
    setSubmitting(true);
    try {
      const upd: InvoiceUpdate = { base_rent_amount: form.base_rent_amount, revenue_share_amount: form.revenue_share_amount, adjustments: form.adjustments, notes: form.notes };
      await update_invoice(editModal.id, upd);
      setEditModal(null);
      showToast('Invoice updated', 'success');
      loadData();
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (inv: InvoiceResponse) => {
    if (inv.status !== 'DRAFT') { showToast('Only DRAFT invoices can be deleted', 'error'); return; }
    if (!window.confirm(`Delete invoice ${inv.invoice_number}?`)) return;
    try {
      await delete_invoice(inv.id);
      showToast('Invoice deleted', 'success');
      loadData();
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const openEdit = (inv: InvoiceResponse) => {
    if (inv.status !== 'DRAFT') { showToast('Only DRAFT invoices can be edited', 'error'); return; }
    setForm({ tenant_id: inv.tenant_id, billing_period_start: inv.billing_period_start, billing_period_end: inv.billing_period_end, base_rent_amount: inv.base_rent_amount, revenue_share_amount: inv.revenue_share_amount, adjustments: inv.adjustments, notes: inv.notes });
    setEditModal(inv);
  };
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Invoices</h1><button className="btn btn-primary" onClick={() => { setForm({ tenant_id: '', billing_period_start: '', billing_period_end: '' }); setCreateModal(true); }}>+ Add Invoice</button></div>
      <div className="card">
        <div className="filters">
          <div className="filter-group"><label className="filter-label">Search</label><input placeholder="Invoice number..." value={filters.search ?? ''} onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })} /></div>
          <div className="filter-group"><label className="filter-label">Tenant</label><select value={filters.tenant_id ?? ''} onChange={e => setFilters({ ...filters, tenant_id: e.target.value || undefined, page: 1 })}><option value="">All</option>{tenants.map(t => <option key={t.id} value={t.id}>{t.legal_name}</option>)}</select></div>
          <div className="filter-group"><label className="filter-label">Status</label><select value={filters.status ?? ''} onChange={e => setFilters({ ...filters, status: e.target.value as InvoiceListParams['status'] || undefined, page: 1 })}><option value="">All</option>{INVOICE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
          <div className="filter-group"><label className="filter-label">Period From</label><input type="date" value={filters.billing_period_from ?? ''} onChange={e => setFilters({ ...filters, billing_period_from: e.target.value || undefined, page: 1 })} /></div>
          <div className="filter-group"><label className="filter-label">Period To</label><input type="date" value={filters.billing_period_to ?? ''} onChange={e => setFilters({ ...filters, billing_period_to: e.target.value || undefined, page: 1 })} /></div>
        </div>
        <DataTable data={invoices} columns={columns} loading={loading} onRowClick={inv => navigate(`/invoices/${inv.id}`)} emptyMessage="No invoices found." actions={inv => (<><button className="btn btn-icon" onClick={() => openEdit(inv)} disabled={inv.status !== 'DRAFT'}>✏️</button><button className="btn btn-icon" onClick={() => handleDelete(inv)} disabled={inv.status !== 'DRAFT'}>🗑️</button></>)} />
        <div className="pagination">
          <div className="pagination-info">Showing {invoices.length} of {total}</div>
          <div className="pagination-controls">
            <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page ?? 1) - 1 })}>Previous</button>
            <button className="btn btn-secondary btn-sm" disabled={invoices.length < (filters.page_size ?? 20)} onClick={() => setFilters({ ...filters, page: (filters.page ?? 1) + 1 })}>Next</button>
          </div>
        </div>
      </div>
      {(createModal || editModal) && (
        <div className="modal-overlay" onClick={() => { setCreateModal(false); setEditModal(null); }}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">{editModal ? 'Edit Invoice' : 'Create Invoice'}</span><button className="btn btn-icon" onClick={() => { setCreateModal(false); setEditModal(null); }}>✕</button></div>
            <div className="modal-body">
              {!editModal && <div className="form-group"><label className="form-label">Tenant <span className="required">*</span></label><select className="form-input" value={form.tenant_id} onChange={e => setForm({ ...form, tenant_id: e.target.value })}><option value="">Select tenant</option>{tenants.map(t => <option key={t.id} value={t.id}>{t.legal_name}</option>)}</select></div>}
              {!editModal && <div className="form-group"><label className="form-label">Period Start <span className="required">*</span></label><input type="date" className="form-input" value={form.billing_period_start} onChange={e => setForm({ ...form, billing_period_start: e.target.value })} /></div>}
              {!editModal && <div className="form-group"><label className="form-label">Period End <span className="required">*</span></label><input type="date" className="form-input" value={form.billing_period_end} onChange={e => setForm({ ...form, billing_period_end: e.target.value })} /></div>}
              <div className="form-group"><label className="form-label">Base Rent Amount</label><input type="number" className="form-input" value={form.base_rent_amount ?? ''} onChange={e => setForm({ ...form, base_rent_amount: e.target.value ? Number(e.target.value) : undefined })} /></div>
              <div className="form-group"><label className="form-label">Revenue Share Amount</label><input type="number" className="form-input" value={form.revenue_share_amount ?? ''} onChange={e => setForm({ ...form, revenue_share_amount: e.target.value ? Number(e.target.value) : undefined })} /></div>
              <div className="form-group"><label className="form-label">Adjustments</label><input type="number" className="form-input" value={form.adjustments ?? ''} onChange={e => setForm({ ...form, adjustments: e.target.value ? Number(e.target.value) : undefined })} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-input" value={form.notes ?? ''} onChange={e => setForm({ ...form, notes: e.target.value || null })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => { setCreateModal(false); setEditModal(null); }}>Cancel</button><button className="btn btn-primary" onClick={editModal ? handleUpdate : handleCreate} disabled={submitting || (!editModal && (!form.tenant_id || !form.billing_period_start || !form.billing_period_end))}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}
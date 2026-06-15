import { useState, useEffect } from 'react';
import { list_invoices, create_invoice, update_invoice, delete_invoice, process_invoice } from '../api-client';
import type { InvoiceResponse, InvoiceCreate, InvoiceUpdate, InvoiceListParams } from '../types';
import { INVOICE_STATUS_OPTIONS, APPROVAL_TIER_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<InvoiceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<InvoiceListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<InvoiceResponse | null>(null);
  const [form, setForm] = useState<InvoiceCreate>({ vendor_id: '', amount: 0, currency: 'USD', invoice_date: '' });
  const [processing, setProcessing] = useState<string | null>(null);
  useEffect(() => {
    loadData();
  }, [filters]);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_invoices(filters);
      setInvoices(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleCreate = async () => {
    try {
      await create_invoice(form);
      setShowModal(false);
      setForm({ vendor_id: '', amount: 0, currency: 'USD', invoice_date: '' });
      setToast('Invoice created successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      const updateData: InvoiceUpdate = { amount: form.amount, description: form.description };
      await update_invoice(editItem.id, updateData);
      setEditItem(null);
      setShowModal(false);
      setToast('Invoice updated successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this invoice?')) return;
    try {
      await delete_invoice(id);
      setToast('Invoice deleted successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleProcess = async (id: string) => {
    setProcessing(id);
    try {
      await process_invoice(id);
      setToast('Processing initiated');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setProcessing(null);
    }
  };
  const getStatusBadge = (status: string) => {
    const colors: Record<string, string> = {
      pending_extraction: 'badge-gray', pending_validation: 'badge-yellow', pending_approval: 'badge-blue',
      approved: 'badge-green', rejected: 'badge-red', escalated: 'badge-purple'
    };
    return <span className={`badge ${colors[status] || 'badge-gray'}`}>{status.replace(/_/g, ' ')}</span>;
  };
  const columns: Column<InvoiceResponse>[] = [
    { key: 'invoice_number', header: 'Invoice #' },
    { key: 'vendor_name', header: 'Vendor' },
    { key: 'amount', header: 'Amount', render: (v) => `$${Number(v).toLocaleString()}` },
    { key: 'status', header: 'Status', render: (v) => getStatusBadge(String(v)) },
    { key: 'approval_tier', header: 'Tier', render: (v) => v ? <span className="badge badge-cyan">{String(v)}</span> : '-' },
    { key: 'invoice_date', header: 'Date', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn btn-sm btn-primary" onClick={(e) => { e.stopPropagation(); handleProcess(row.id); }} disabled={processing === row.id}>
          {processing === row.id ? '...' : '⚡'}
        </button>
        <button className="btn btn-sm btn-secondary" onClick={(e) => { e.stopPropagation(); setEditItem(row); setForm({ vendor_id: row.vendor_id, amount: row.amount, currency: row.currency, invoice_date: row.invoice_date, description: row.description }); setShowModal(true); }}>✏️</button>
        <button className="btn btn-sm btn-danger" onClick={(e) => { e.stopPropagation(); handleDelete(row.id); }}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Invoices</h1>
          <p className="page-subtitle">{total} total invoices</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditItem(null); setForm({ vendor_id: '', amount: 0, currency: 'USD', invoice_date: '' }); setShowModal(true); }}>+ New Invoice</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" type="text" placeholder="Invoice # or vendor" value={filters.search || ''} onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value as InvoiceListParams['status'] || undefined, page: 1 })}>
            <option value="">All</option>
            {INVOICE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Tier</label>
          <select className="filter-select" value={filters.approval_tier || ''} onChange={(e) => setFilters({ ...filters, approval_tier: e.target.value as InvoiceListParams['approval_tier'] || undefined, page: 1 })}>
            <option value="">All</option>
            {APPROVAL_TIER_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Min Amount</label>
          <input className="filter-input" type="number" placeholder="0" value={filters.min_amount || ''} onChange={(e) => setFilters({ ...filters, min_amount: e.target.value ? Number(e.target.value) : undefined, page: 1 })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Max Amount</label>
          <input className="filter-input" type="number" placeholder="∞" value={filters.max_amount || ''} onChange={(e) => setFilters({ ...filters, max_amount: e.target.value ? Number(e.target.value) : undefined, page: 1 })} />
        </div>
      </div>
      {loading ? (
        <div className="loading-spinner"><div className="spinner"></div></div>
      ) : error ? (
        <div className="card" style={{ color: 'var(--accent-danger)' }}>Error: {error}</div>
      ) : (
        <>
          <DataTable data={invoices} columns={columns} keyField="id" />
          <div className="pagination">
            <div className="pagination-info">Showing {invoices.length} of {total}</div>
            <div className="pagination-buttons">
              <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => i + 1).map(p => (
                <button key={p} className={`pagination-btn ${filters.page === p ? 'active' : ''}`} onClick={() => setFilters({ ...filters, page: p })}>{p}</button>
              ))}
              <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
            </div>
          </div>
        </>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editItem ? 'Edit Invoice' : 'New Invoice'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Vendor ID</label>
                <input className="form-input" type="text" value={form.vendor_id} onChange={(e) => setForm({ ...form, vendor_id: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Amount</label>
                  <input className="form-input" type="number" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Currency</label>
                  <input className="form-input" type="text" value={form.currency || 'USD'} onChange={(e) => setForm({ ...form, currency: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Invoice Date</label>
                <input className="form-input" type="date" value={form.invoice_date} onChange={(e) => setForm({ ...form, invoice_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast success" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}
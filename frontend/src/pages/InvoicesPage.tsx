import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_invoices, create_invoice, update_invoice, delete_invoice, list_suppliers } from '../api-client';
import type { InvoiceResponse, InvoiceCreateRequest, InvoiceUpdateRequest, InvoiceListParams, SupplierResponse, InvoiceStatus } from '../types';
import { INVOICE_STATUS_OPTIONS } from '../types';
const CURRENCY_OPTIONS = ['USD', 'EUR', 'GBP'] as const;
export default function InvoicesPage() {
  const navigate = useNavigate();
  const [invoices, setInvoices] = useState<InvoiceResponse[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<InvoiceListParams>({ page: 1, page_size: 20 });
  const [totalPages, setTotalPages] = useState(0);
  const [total, setTotal] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<InvoiceResponse | null>(null);
  const [form, setForm] = useState<InvoiceCreateRequest>({ invoice_number: '', supplier_id: '', amount: 0, currency: 'USD', due_date: '', description: '' });
  const [submitting, setSubmitting] = useState(false);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    loadSuppliers();
  }, []);
  useEffect(() => {
    loadInvoices();
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const loadSuppliers = async () => {
    try {
      const res = await list_suppliers({ page_size: 100 });
      setSuppliers(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  const loadInvoices = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_invoices(filters);
      setInvoices(res.items);
      setTotalPages(res.total_pages);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined, page: 1 }));
    }, 300));
  };
  const handleCreate = () => {
    setEditingInvoice(null);
    setForm({ invoice_number: '', supplier_id: suppliers[0]?.id || '', amount: 0, currency: 'USD', due_date: '', description: '' });
    setShowModal(true);
  };
  const handleEdit = (invoice: InvoiceResponse) => {
    setEditingInvoice(invoice);
    setForm({ invoice_number: invoice.invoice_number, supplier_id: invoice.supplier_id, amount: invoice.amount, currency: invoice.currency, due_date: invoice.due_date, description: invoice.description });
    setShowModal(true);
  };
  const handleDelete = async (invoice: InvoiceResponse) => {
    if (!window.confirm(`Delete invoice ${invoice.invoice_number}?`)) return;
    try {
      await delete_invoice(invoice.id);
      setInvoices(prev => prev.filter(i => i.id !== invoice.id));
      setToast('Invoice deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingInvoice) {
        const updateData: InvoiceUpdateRequest = { invoice_number: form.invoice_number, amount: form.amount, currency: form.currency, due_date: form.due_date, description: form.description };
        const updated = await update_invoice(editingInvoice.id, updateData);
        setInvoices(prev => prev.map(i => i.id === updated.id ? updated : i));
        setToast('Invoice updated');
      } else {
        const created = await create_invoice(form);
        setInvoices(prev => [created, ...prev]);
        setToast('Invoice created');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);
  };
  const formatDate = (date: string) => new Date(date).toLocaleDateString();
  const isOverdue = (dueDate: string, status: InvoiceStatus) => {
    if (status === 'paid' || status === 'archived') return false;
    return new Date(dueDate) < new Date();
  };
  const columns: Column<InvoiceResponse>[] = [
    { key: 'invoice_number', header: 'Invoice #' },
    { key: 'supplier_name', header: 'Supplier' },
    { key: 'amount', header: 'Amount', render: (_, row) => <span className="amount">{formatCurrency(row.amount, row.currency)}</span> },
    { key: 'currency', header: 'Currency' },
    { key: 'due_date', header: 'Due Date', render: (_, row) => <span className={isOverdue(row.due_date, row.status) ? 'overdue' : ''}>{formatDate(row.due_date)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`status-pill status-${v}`}>{String(v).replace(/_/g, ' ')}</span> },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(String(v)) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions" onClick={e => e.stopPropagation()}>
        <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/invoices/${row.id}`)}>Details</button>
        {row.status === 'pending_validation' && <button className="btn btn-sm btn-icon" onClick={() => handleEdit(row)}>✏️</button>}
        {row.status === 'pending_validation' && <button className="btn btn-sm btn-icon" onClick={() => handleDelete(row)}>🗑️</button>}
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Invoices</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-icon" onClick={loadInvoices} title="Refresh">🔄</button>
          <button className="btn btn-primary" onClick={handleCreate}>+ Upload Invoice</button>
        </div>
      </div>
      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label>Search</label>
            <input type="text" placeholder="Invoice # or supplier..." onChange={e => handleSearch(e.target.value)} />
          </div>
          <div className="filter-group">
            <label>Status</label>
            <select value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as InvoiceStatus || undefined, page: 1 }))}>
              <option value="">All</option>
              {INVOICE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label>Supplier</label>
            <select value={filters.supplier_id || ''} onChange={e => setFilters(f => ({ ...f, supplier_id: e.target.value || undefined, page: 1 }))}>
              <option value="">All</option>
              {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label>Min Amount</label>
            <input type="number" min="0" step="0.01" value={filters.min_amount || ''} onChange={e => setFilters(f => ({ ...f, min_amount: e.target.value ? Number(e.target.value) : undefined, page: 1 }))} />
          </div>
          <div className="filter-group">
            <label>Max Amount</label>
            <input type="number" min="0" step="0.01" value={filters.max_amount || ''} onChange={e => setFilters(f => ({ ...f, max_amount: e.target.value ? Number(e.target.value) : undefined, page: 1 }))} />
          </div>
        </div>
        {error && <div className="error">{error}</div>}
        {loading ? <div className="loading">Loading...</div> : (
          <>
            <DataTable data={invoices} columns={columns} keyField="id" onRowClick={row => navigate(`/invoices/${row.id}`)} />
            <div className="pagination">
              <span className="pagination-info">Showing {invoices.length} of {total} invoices</span>
              <div className="pagination-controls">
                <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
                <span style={{ padding: '0.5rem' }}>Page {filters.page} of {totalPages}</span>
                <button className="btn btn-sm btn-secondary" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingInvoice ? 'Edit Invoice' : 'Upload Invoice'}</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="required">Invoice Number</label>
                  <input type="text" required maxLength={50} value={form.invoice_number} onChange={e => setForm(f => ({ ...f, invoice_number: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="required">Supplier</label>
                  <select required value={form.supplier_id} onChange={e => setForm(f => ({ ...f, supplier_id: e.target.value }))} disabled={!!editingInvoice}>
                    <option value="">Select supplier...</option>
                    {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="required">Amount</label>
                  <input type="number" required min="0.01" step="0.01" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label className="required">Currency</label>
                  <select required value={form.currency} onChange={e => setForm(f => ({ ...f, currency: e.target.value }))}>
                    {CURRENCY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="required">Due Date</label>
                  <input type="date" required value={form.due_date} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="required">Description</label>
                  <textarea required maxLength={500} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : editingInvoice ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
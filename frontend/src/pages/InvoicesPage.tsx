import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_invoices, create_invoice, update_invoice, delete_invoice, list_patients } from '../api-client';
import type { Invoice, InvoiceCreate, InvoiceUpdate, InvoiceListParams, Patient, InvoiceStatus } from '../types';
import { INVOICE_STATUS_OPTIONS } from '../types';
const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const formatCurrency = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const getStatusPill = (s: string) => {
  const map: Record<string, string> = { draft: 'pill-gray', pending: 'pill-yellow', paid: 'pill-green', partially_paid: 'pill-blue', overdue: 'pill-red', cancelled: 'pill-gray' };
  return map[s] || 'pill-gray';
};
export default function InvoicesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<InvoiceListParams>({ page: 1, page_size: 20, status: (searchParams.get('status') as InvoiceStatus) || '' });
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editInvoice, setEditInvoice] = useState<Invoice | null>(null);
  const [form, setForm] = useState<InvoiceCreate>({ patient_id: '', invoice_date: '', due_date: '', items: [{ description: '', quantity: 1, unit_price: 0 }] });
  const [submitting, setSubmitting] = useState(false);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const loadData = async (p: InvoiceListParams) => {
    setLoading(true);
    try {
      const res = await list_invoices(p);
      setInvoices(res.items);
      setTotalPages(res.total_pages);
      setTotal(res.total);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => {
    const load = async () => { const res = await list_patients({ page_size: 100 }); setPatients(res.items); };
    load();
  }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openCreate = () => {
    setEditInvoice(null);
    setForm({ patient_id: '', invoice_date: '', due_date: '', items: [{ description: '', quantity: 1, unit_price: 0 }], tax_amount: 0, discount_amount: 0 });
    setShowModal(true);
  };
  const openEdit = (inv: Invoice) => {
    setEditInvoice(inv);
    setForm({ patient_id: inv.patient_id, invoice_date: inv.invoice_date, due_date: inv.due_date, items: inv.items.map(i => ({ description: i.description, quantity: i.quantity, unit_price: i.unit_price })), tax_amount: inv.tax_amount, discount_amount: inv.discount_amount, notes: inv.notes });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editInvoice) {
        const upd: InvoiceUpdate = { due_date: form.due_date, items: form.items, tax_amount: form.tax_amount, discount_amount: form.discount_amount, notes: form.notes };
        await update_invoice(editInvoice.id, upd);
        setToast('Invoice updated');
      } else {
        await create_invoice(form);
        setToast('Invoice created');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to cancel this invoice?')) return;
    try {
      await delete_invoice(id);
      setToast('Invoice cancelled');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleStatusChange = async (id: string, status: InvoiceStatus) => {
    try {
      await update_invoice(id, { status });
      setToast('Status updated');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
    finally { setStatusDropdown(null); }
  };
  const addItem = () => setForm({ ...form, items: [...form.items, { description: '', quantity: 1, unit_price: 0 }] });
  const removeItem = (idx: number) => setForm({ ...form, items: form.items.filter((_, i) => i !== idx) });
  const updateItem = (idx: number, field: string, value: string | number) => {
    const items = [...form.items];
    items[idx] = { ...items[idx], [field]: field === 'description' ? value : Number(value) };
    setForm({ ...form, items });
  };
  const columns: Column<Invoice>[] = [
    { key: 'invoice_number', header: 'Invoice #' },
    { key: 'patient_name', header: 'Patient', render: (v, row) => <span className="link" onClick={e => { e.stopPropagation(); navigate(`/patients/${row.patient_id}`); }}>{v as string}</span> },
    { key: 'invoice_date', header: 'Date', render: v => formatDate(v as string) },
    { key: 'due_date', header: 'Due', render: v => formatDate(v as string) },
    { key: 'total_amount', header: 'Total', render: v => formatCurrency(v as number) },
    { key: 'amount_paid', header: 'Paid', render: v => formatCurrency(v as number) },
    { key: 'balance_due', header: 'Balance', render: v => formatCurrency(v as number) },
    { key: 'status', header: 'Status', render: (v, row) => (
      <div className="status-dropdown" onClick={e => e.stopPropagation()}>
        <span className={`pill ${getStatusPill(v as string)}`} style={{ cursor: 'pointer' }} onClick={() => setStatusDropdown(statusDropdown === row.id ? null : row.id)}>{(v as string).replace('_', ' ')}</span>
        {statusDropdown === row.id && (
          <div className="status-dropdown-menu">
            {INVOICE_STATUS_OPTIONS.map(s => <div key={s} className="status-dropdown-item" onClick={() => handleStatusChange(row.id, s)}>{s.replace('_', ' ')}</div>)}
          </div>
        )}
      </div>
    ) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="icon-btn" onClick={() => openEdit(row)}><svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg></button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)}><svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
      </div>
    ) },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Invoices</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Create Invoice</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <span className="filter-label">Patient</span>
          <select className="filter-select" value={filters.patient_id || ''} onChange={e => setFilters({ ...filters, patient_id: e.target.value, page: 1 })}>
            <option value="">All Patients</option>
            {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <span className="filter-label">Status</span>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as InvoiceListParams['status'], page: 1 })}>
            <option value="">All</option>
            {INVOICE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <span className="filter-label">From</span>
          <input type="date" className="filter-input" value={filters.date_from || ''} onChange={e => setFilters({ ...filters, date_from: e.target.value, page: 1 })} />
        </div>
        <div className="filter-group">
          <span className="filter-label">To</span>
          <input type="date" className="filter-input" value={filters.date_to || ''} onChange={e => setFilters({ ...filters, date_to: e.target.value, page: 1 })} />
        </div>
      </div>
      <div className="card">
        <DataTable data={invoices} columns={columns} loading={loading} onRowClick={inv => navigate(`/invoices/${inv.id}`)} emptyMessage="No invoices found" />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
            <span className="pagination-info">Page {filters.page} of {totalPages} ({total} total)</span>
            <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editInvoice ? 'Edit Invoice' : 'Create Invoice'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}><svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Patient <span className="required">*</span></label>
                <select className="form-select" value={form.patient_id} onChange={e => setForm({ ...form, patient_id: e.target.value })} disabled={!!editInvoice}>
                  <option value="">Select patient...</option>
                  {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Invoice Date <span className="required">*</span></label><input type="date" className="form-input" value={form.invoice_date} onChange={e => setForm({ ...form, invoice_date: e.target.value })} disabled={!!editInvoice} /></div>
                <div className="form-group"><label className="form-label">Due Date <span className="required">*</span></label><input type="date" className="form-input" value={form.due_date} onChange={e => setForm({ ...form, due_date: e.target.value })} /></div>
              </div>
              <div className="form-group">
                <label className="form-label">Line Items <span className="required">*</span></label>
                {form.items.map((item, idx) => (
                  <div key={idx} className="item-row">
                    <div className="form-group"><input className="form-input" placeholder="Description" value={item.description} onChange={e => updateItem(idx, 'description', e.target.value)} /></div>
                    <div className="form-group"><input type="number" className="form-input" placeholder="Qty" min="1" value={item.quantity} onChange={e => updateItem(idx, 'quantity', e.target.value)} /></div>
                    <div className="form-group"><input type="number" className="form-input" placeholder="Price" min="0" step="0.01" value={item.unit_price} onChange={e => updateItem(idx, 'unit_price', e.target.value)} /></div>
                    {form.items.length > 1 && <button type="button" className="remove-item-btn" onClick={() => removeItem(idx)}>✕</button>}
                  </div>
                ))}
                <button type="button" className="add-item-btn" onClick={addItem}>+ Add Item</button>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Tax Amount</label><input type="number" className="form-input" min="0" step="0.01" value={form.tax_amount || 0} onChange={e => setForm({ ...form, tax_amount: Number(e.target.value) })} /></div>
                <div className="form-group"><label className="form-label">Discount Amount</label><input type="number" className="form-input" min="0" step="0.01" value={form.discount_amount || 0} onChange={e => setForm({ ...form, discount_amount: Number(e.target.value) })} /></div>
              </div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : editInvoice ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.toLowerCase().includes('error') ? 'error' : ''}`}>{toast}</div>}
    </div>
  );
}
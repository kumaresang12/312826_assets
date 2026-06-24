import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_invoices, list_patients, create_invoice, update_invoice, delete_invoice } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { Invoice, InvoiceCreate, InvoiceUpdate, InvoiceListParams, InvoiceStatus, Patient, LineItem } from '../types';
import { INVOICE_STATUS_OPTIONS } from '../types';

function formatDate(d: string): string { return new Date(d).toLocaleDateString('en-US'); }
function formatCurrency(v: number): string { return '$' + v.toFixed(2); }
function capitalize(s: string): string { return s.charAt(0).toUpperCase() + s.slice(1).replace('_', ' '); }
function getStatusClass(s: InvoiceStatus): string {
  if (s === 'paid') return 'pill-green';
  if (s === 'draft' || s === 'cancelled') return 'pill-gray';
  if (s === 'pending') return 'pill-blue';
  if (s === 'partially_paid') return 'pill-yellow';
  if (s === 'overdue') return 'pill-red';
  return 'pill-gray';
}

export default function BillingPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<InvoiceListParams>({
    page: 1,
    page_size: 20,
    status: searchParams.get('status') as InvoiceStatus || undefined,
    date_from: searchParams.get('date_from') || undefined,
    date_to: searchParams.get('date_to') || undefined,
  });
  const [showModal, setShowModal] = useState(false);
  const [editInv, setEditInv] = useState<Invoice | null>(null);
  const [form, setForm] = useState<InvoiceCreate>({ patient_id: '', line_items: [{ description: '', quantity: 1, unit_price: 0 }] });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);

  const loadData = async (params: InvoiceListParams) => {
    setLoading(true);
    try {
      const [res, pRes] = await Promise.all([list_invoices(params), list_patients({ page_size: 100 })]);
      setInvoices(res.items);
      setPage(res.page);
      setTotalPages(res.total_pages);
      setPatients(pRes.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(filters); }, [filters]);

  const openCreate = () => {
    setEditInv(null);
    setForm({ patient_id: '', line_items: [{ description: '', quantity: 1, unit_price: 0 }] });
    setShowModal(true);
  };

  const openEdit = (inv: Invoice) => {
    setEditInv(inv);
    setForm({
      patient_id: inv.patient_id,
      due_date: inv.due_date,
      notes: inv.notes,
      line_items: inv.line_items.map(li => ({ description: li.description, cpt_code: li.cpt_code, quantity: li.quantity, unit_price: li.unit_price })),
    });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editInv) {
        const { patient_id, ...updateData } = form;
        await update_invoice(editInv.id, updateData as InvoiceUpdate);
        setToast('Invoice updated');
      } else {
        await create_invoice(form);
        setToast('Invoice created');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this invoice?')) return;
    try {
      await delete_invoice(id);
      setToast('Invoice deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleStatusChange = async (inv: Invoice, status: InvoiceStatus) => {
    try {
      await update_invoice(inv.id, { status });
      setToast('Status updated');
      setStatusDropdown(null);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const addLineItem = () => {
    setForm(f => ({ ...f, line_items: [...f.line_items, { description: '', quantity: 1, unit_price: 0 }] }));
  };

  const updateLineItem = (idx: number, field: keyof LineItem, value: string | number) => {
    setForm(f => ({
      ...f,
      line_items: f.line_items.map((li, i) => i === idx ? { ...li, [field]: value } : li)
    }));
  };

  const removeLineItem = (idx: number) => {
    setForm(f => ({ ...f, line_items: f.line_items.filter((_, i) => i !== idx) }));
  };

  const columns: Column<Invoice>[] = [
    { key: 'invoice_number', header: 'Invoice #' },
    { key: 'patient_name', header: 'Patient' },
    { key: 'invoice_date', header: 'Date', render: (v) => formatDate(v as string) },
    { key: 'due_date', header: 'Due Date', render: (v) => v ? formatDate(v as string) : '-' },
    { key: 'total_amount', header: 'Total', render: (v) => formatCurrency(v as number) },
    { key: 'balance_due', header: 'Balance Due', render: (v) => formatCurrency(v as number) },
    {
      key: 'status', header: 'Status', render: (v, r) => (
        <div className="inline-dropdown">
          <span className={`pill ${getStatusClass(v as InvoiceStatus)}`} onClick={(e) => { e.stopPropagation(); setStatusDropdown(statusDropdown === r.id ? null : r.id); }} style={{ cursor: 'pointer' }}>
            {capitalize(v as string)}
          </span>
          {statusDropdown === r.id && (
            <div className="dropdown-menu">
              {INVOICE_STATUS_OPTIONS.map(s => (
                <div key={s} className="dropdown-item" onClick={(e) => { e.stopPropagation(); handleStatusChange(r, s); }}>{capitalize(s)}</div>
              ))}
            </div>
          )}
        </div>
      )
    },
    {
      key: 'id', header: 'Actions', render: (_, r) => (
        <div className="actions" onClick={e => e.stopPropagation()}>
          <button className="action-btn" onClick={() => openEdit(r)} title="Edit">
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
          </button>
          <button className="action-btn danger" onClick={() => handleDelete(r.id)} title="Delete">
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
          </button>
        </div>
      )
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Billing</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Create Invoice</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as InvoiceStatus || undefined, page: 1 }))}>
            <option value="">All</option>
            {INVOICE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{capitalize(s)}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">From</label>
          <input type="date" className="input" value={filters.date_from || ''} onChange={e => setFilters(f => ({ ...f, date_from: e.target.value || undefined, page: 1 }))} />
        </div>
        <div className="filter-group">
          <label className="filter-label">To</label>
          <input type="date" className="input" value={filters.date_to || ''} onChange={e => setFilters(f => ({ ...f, date_to: e.target.value || undefined, page: 1 }))} />
        </div>
      </div>
      <DataTable data={invoices} columns={columns} loading={loading} onRowClick={r => navigate(`/billing/${r.id}`)} emptyMessage="No invoices found." />
      {totalPages > 1 && (
        <div className="pagination">
          <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
          <span className="pagination-info">Page {page} of {totalPages}</span>
          <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <h2 className="modal-title">{editInv ? 'Edit Invoice' : 'Create Invoice'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              {!editInv && (
                <div className="form-group">
                  <label className="form-label">Patient <span className="required">*</span></label>
                  <select className="form-select" value={form.patient_id} onChange={e => setForm(f => ({ ...f, patient_id: e.target.value }))}>
                    <option value="">Select patient...</option>
                    {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name} ({p.mrn})</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="form-input" value={form.due_date || ''} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Line Items <span className="required">*</span></label>
                <div className="line-items-list">
                  {form.line_items.map((li, idx) => (
                    <div key={idx} className="line-item-row">
                      <input className="form-input" placeholder="Description" value={li.description} onChange={e => updateLineItem(idx, 'description', e.target.value)} />
                      <input className="form-input" placeholder="CPT" value={li.cpt_code || ''} onChange={e => updateLineItem(idx, 'cpt_code', e.target.value)} style={{ width: 80 }} />
                      <input type="number" className="form-input" placeholder="Qty" value={li.quantity} onChange={e => updateLineItem(idx, 'quantity', Number(e.target.value))} style={{ width: 60 }} />
                      <input type="number" step="0.01" className="form-input" placeholder="Price" value={li.unit_price} onChange={e => updateLineItem(idx, 'unit_price', Number(e.target.value))} style={{ width: 80 }} />
                      <button type="button" className="action-btn danger" onClick={() => removeLineItem(idx)} disabled={form.line_items.length === 1}>✕</button>
                    </div>
                  ))}
                </div>
                <button type="button" className="btn btn-sm btn-secondary add-line-btn" onClick={addLineItem}>+ Add Line</button>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}
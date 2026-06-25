import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { get_invoices, create_invoice, update_invoice, delete_invoice, get_patients, get_appointments } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { INVOICE_STATUS_OPTIONS } from '../types';
import type { InvoiceResponse, InvoiceCreate, InvoiceUpdate, InvoiceListParams, InvoiceStatus, InvoiceItemCreate, PatientResponse, AppointmentResponse } from '../types';
function formatDate(date: string) {
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
}
function getStatusPill(status: InvoiceStatus) {
  const map: Record<InvoiceStatus, string> = { draft: 'pill-gray', pending: 'pill-blue', paid: 'pill-green', partially_paid: 'pill-yellow', overdue: 'pill-red', cancelled: 'pill-gray' };
  return map[status];
}
export default function BillingPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [invoices, setInvoices] = useState<InvoiceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<InvoiceListParams>(() => {
    const f: InvoiceListParams = {};
    if (searchParams.get('status')) f.status = searchParams.get('status') as InvoiceStatus;
    return f;
  });
  const [showModal, setShowModal] = useState(false);
  const [editInvoice, setEditInvoice] = useState<InvoiceResponse | null>(null);
  const [form, setForm] = useState<InvoiceCreate>({ patient_id: '', due_date: '', items: [{ description: '', quantity: 1, unit_price: 0 }] });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([]);
  useEffect(() => {
    const load = async () => {
      const [p, a] = await Promise.all([get_patients({ page_size: 100 }), get_appointments({ page_size: 100 })]);
      setPatients(p.items);
      setAppointments(a.items);
    };
    load();
  }, []);
  const loadData = async (params: InvoiceListParams) => {
    setLoading(true);
    try {
      const res = await get_invoices(params);
      setInvoices(res.items);
      setTotal(res.total);
      setPage(res.page);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_invoice(form);
      setShowModal(false);
      setForm({ patient_id: '', due_date: '', items: [{ description: '', quantity: 1, unit_price: 0 }] });
      loadData(filters);
      setToast('Invoice created');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleUpdate = async () => {
    if (!editInvoice) return;
    setSubmitting(true);
    try {
      const data: InvoiceUpdate = { due_date: form.due_date, notes: form.notes };
      await update_invoice(editInvoice.id, data);
      setEditInvoice(null);
      loadData(filters);
      setToast('Invoice updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this invoice?')) return;
    try {
      await delete_invoice(id);
      loadData(filters);
      setToast('Invoice deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const addItem = () => {
    setForm(f => ({ ...f, items: [...f.items, { description: '', quantity: 1, unit_price: 0 }] }));
  };
  const removeItem = (index: number) => {
    setForm(f => ({ ...f, items: f.items.filter((_, i) => i !== index) }));
  };
  const updateItem = (index: number, field: keyof InvoiceItemCreate, value: string | number) => {
    setForm(f => ({
      ...f,
      items: f.items.map((item, i) => i === index ? { ...item, [field]: value } : item)
    }));
  };
  const columns: Column<InvoiceResponse>[] = [
    { key: 'invoice_number', header: 'Invoice #' },
    { key: 'patient_name', header: 'Patient' },
    { key: 'due_date', header: 'Due Date', render: v => formatDate(String(v)) },
    { key: 'total_amount', header: 'Total', render: v => formatCurrency(Number(v)) },
    { key: 'paid_amount', header: 'Paid', render: v => formatCurrency(Number(v)) },
    { key: 'balance_due', header: 'Balance', render: v => formatCurrency(Number(v)) },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${getStatusPill(v as InvoiceStatus)}`}>{String(v).replace('_', ' ')}</span> }
  ];
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Billing</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Create Invoice</button>
      </div>
      <div className="card">
        <div className="filters">
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as InvoiceStatus || undefined, page: 1 }))}>
            <option value="">All Status</option>
            {INVOICE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
          <input className="filter-input" type="date" value={filters.date_from || ''} onChange={e => setFilters(f => ({ ...f, date_from: e.target.value || undefined, page: 1 }))} placeholder="From" />
          <input className="filter-input" type="date" value={filters.date_to || ''} onChange={e => setFilters(f => ({ ...f, date_to: e.target.value || undefined, page: 1 }))} placeholder="To" />
        </div>
        {loading ? <div className="loading">Loading...</div> : error ? <div className="error">{error}</div> : invoices.length === 0 ? <div className="empty">No invoices found</div> : (
          <>
            <DataTable data={invoices} columns={columns} onRowClick={row => navigate(`/billing/${row.id}`)} actions={row => (
              <div className="actions">
                <button className="icon-btn" onClick={() => { setEditInvoice(row); setForm({ patient_id: row.patient_id, appointment_id: row.appointment_id, due_date: row.due_date, notes: row.notes, items: [] }); }}>✏️</button>
                {row.status === 'draft' && <button className="icon-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>}
              </div>
            )} />
            <div className="pagination">
              <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
              <span>Page {page} of {Math.ceil(total / 20)}</span>
              <button className="btn btn-sm btn-secondary" disabled={page * 20 >= total} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {(showModal || editInvoice) && (
        <div className="modal-overlay" onClick={() => { setShowModal(false); setEditInvoice(null); }}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editInvoice ? 'Edit Invoice' : 'Create Invoice'}</h2>
              <button className="modal-close" onClick={() => { setShowModal(false); setEditInvoice(null); }}>&times;</button>
            </div>
            <div className="modal-body">
              {!editInvoice && (
                <>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Patient <span className="required">*</span></label>
                      <select className="form-select" value={form.patient_id} onChange={e => setForm(f => ({ ...f, patient_id: e.target.value }))}>
                        <option value="">Select Patient</option>
                        {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Appointment</label>
                      <select className="form-select" value={form.appointment_id || ''} onChange={e => setForm(f => ({ ...f, appointment_id: e.target.value || null }))}>
                        <option value="">None</option>
                        {appointments.filter(a => a.patient_id === form.patient_id).map(a => <option key={a.id} value={a.id}>{formatDate(a.appointment_datetime)} - {a.doctor_name}</option>)}
                      </select>
                    </div>
                  </div>
                </>
              )}
              <div className="form-group">
                <label className="form-label">Due Date <span className="required">*</span></label>
                <input className="form-input" type="date" value={form.due_date} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value || null }))} />
              </div>
              {!editInvoice && (
                <div className="invoice-items">
                  <label className="form-label">Items <span className="required">*</span></label>
                  {form.items.map((item, idx) => (
                    <div key={idx} className="item-row">
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <input className="form-input" placeholder="Description" value={item.description} onChange={e => updateItem(idx, 'description', e.target.value)} />
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <input className="form-input" type="number" min="1" placeholder="Qty" value={item.quantity} onChange={e => updateItem(idx, 'quantity', parseInt(e.target.value) || 1)} />
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <input className="form-input" type="number" step="0.01" placeholder="Price" value={item.unit_price} onChange={e => updateItem(idx, 'unit_price', parseFloat(e.target.value) || 0)} />
                      </div>
                      <button className="btn btn-sm btn-danger" onClick={() => removeItem(idx)} disabled={form.items.length === 1}>×</button>
                    </div>
                  ))}
                  <button className="btn btn-sm btn-secondary add-item-btn" onClick={addItem}>+ Add Item</button>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => { setShowModal(false); setEditInvoice(null); }}>Cancel</button>
              <button className="btn btn-primary" onClick={editInvoice ? handleUpdate : handleCreate} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
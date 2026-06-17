import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_invoices, create_invoice, update_invoice, delete_invoice, list_patients, list_appointments } from '../api-client';
import type { InvoiceResponse, InvoiceCreate, InvoiceUpdate, InvoiceListParams, PatientResponse, AppointmentResponse, LineItem } from '../types';
import { INVOICE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusPill = (s: string) => {
  const cls = s === 'draft' ? 'pill-gray' : s === 'pending' ? 'pill-yellow' : s === 'paid' ? 'pill-green' : s === 'partially_paid' ? 'pill-orange' : s === 'overdue' ? 'pill-red' : 'pill-gray';
  return <span className={`pill ${cls}`}>{s.replace('_', ' ')}</span>;
};
export default function InvoicesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [invoices, setInvoices] = useState<InvoiceResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<InvoiceListParams>({
    patient_id: undefined, status: searchParams.get('status') as InvoiceListParams['status'] || undefined,
    date_from: undefined, date_to: undefined, page: 1, page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editInvoice, setEditInvoice] = useState<InvoiceResponse | null>(null);
  const [form, setForm] = useState<InvoiceCreate>({ patient_id: '', invoice_date: new Date().toISOString().split('T')[0], due_date: '', line_items: [{ description: '', quantity: 1, unit_price: 0 }] });
  const [submitting, setSubmitting] = useState(false);
  const loadData = async (p: InvoiceListParams) => {
    setLoading(true);
    try {
      const res = await list_invoices(p);
      setInvoices(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => {
    const loadOptions = async () => {
      try {
        const [pRes, aRes] = await Promise.all([list_patients({ page_size: 100 }), list_appointments({ page_size: 100 })]);
        setPatients(pRes.items);
        setAppointments(aRes.items);
      } catch (e) { console.error(e); }
    };
    loadOptions();
  }, []);
  const openCreate = () => {
    setEditInvoice(null);
    const today = new Date().toISOString().split('T')[0];
    const due = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    setForm({ patient_id: '', invoice_date: today, due_date: due, line_items: [{ description: '', quantity: 1, unit_price: 0 }] });
    setShowModal(true);
  };
  const openEdit = (i: InvoiceResponse) => {
    setEditInvoice(i);
    setForm({ patient_id: i.patient_id, appointment_id: i.appointment_id, invoice_date: i.invoice_date, due_date: i.due_date, line_items: i.line_items, notes: i.notes });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editInvoice) {
        const updated = await update_invoice(editInvoice.id, { due_date: form.due_date, notes: form.notes } as InvoiceUpdate);
        setInvoices(is => is.map(i => i.id === updated.id ? updated : i));
        setToast('Invoice updated');
      } else {
        const created = await create_invoice(form);
        setInvoices(is => [created, ...is]);
        setToast('Invoice created');
      }
      setShowModal(false);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Cancel this invoice?')) return;
    try {
      await delete_invoice(id);
      setInvoices(is => is.filter(i => i.id !== id));
      setToast('Invoice cancelled');
    } catch (e) { setToast((e as Error).message); }
  };
  const addLineItem = () => setForm(f => ({ ...f, line_items: [...f.line_items, { description: '', quantity: 1, unit_price: 0 }] }));
  const updateLineItem = (idx: number, field: keyof LineItem, value: string | number) => {
    setForm(f => ({ ...f, line_items: f.line_items.map((item, i) => i === idx ? { ...item, [field]: value } : item) }));
  };
  const removeLineItem = (idx: number) => setForm(f => ({ ...f, line_items: f.line_items.filter((_, i) => i !== idx) }));
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const columns: Column<InvoiceResponse>[] = [
    { key: 'invoice_number', header: 'Invoice #' },
    { key: 'patient_name', header: 'Patient' },
    { key: 'invoice_date', header: 'Date', render: v => new Date(v as string).toLocaleDateString() },
    { key: 'due_date', header: 'Due', render: v => new Date(v as string).toLocaleDateString() },
    { key: 'total_amount', header: 'Total', render: v => `$${(v as number).toFixed(2)}` },
    { key: 'balance_due', header: 'Balance', render: v => `$${(v as number).toFixed(2)}` },
    { key: 'status', header: 'Status', render: v => statusPill(v as string) },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Billing</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Create Invoice</button>
      </div>
      <div className="filters-bar">
        <select className="filter-select" value={filters.patient_id || ''} onChange={e => setFilters(f => ({ ...f, patient_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Patients</option>
          {patients.map(p => <option key={p.id} value={p.id}>{p.last_name}, {p.first_name}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as InvoiceListParams['status'] || undefined, page: 1 }))}>
          <option value="">All Status</option>
          {INVOICE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <input type="date" className="filter-input" value={filters.date_from || ''} onChange={e => setFilters(f => ({ ...f, date_from: e.target.value || undefined, page: 1 }))} />
        <input type="date" className="filter-input" value={filters.date_to || ''} onChange={e => setFilters(f => ({ ...f, date_to: e.target.value || undefined, page: 1 }))} />
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div className="error">{error}</div> : invoices.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-text">No invoices found.</div>
            <button className="btn btn-primary" onClick={openCreate}>Create Invoice</button>
          </div>
        ) : (
          <>
            <DataTable data={invoices} columns={columns} onRowClick={i => navigate(`/billing/${i.id}`)} actions={i => (
              <>
                <button className="btn-icon" onClick={() => openEdit(i)}>✏️</button>
                <button className="btn-icon" onClick={() => handleDelete(i.id)}>🗑️</button>
              </>
            )} />
            <div className="pagination">
              <div className="pagination-info">Showing {invoices.length} of {total}</div>
              <div className="pagination-controls">
                <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
                <span>Page {page} of {totalPages}</span>
                <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">{editInvoice ? 'Edit Invoice' : 'Create Invoice'}</div>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label required">Patient</label><select className="form-select" value={form.patient_id} onChange={e => setForm(f => ({ ...f, patient_id: e.target.value }))} disabled={!!editInvoice}><option value="">Select patient...</option>{patients.map(p => <option key={p.id} value={p.id}>{p.last_name}, {p.first_name}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Appointment</label><select className="form-select" value={form.appointment_id || ''} onChange={e => setForm(f => ({ ...f, appointment_id: e.target.value || undefined }))} disabled={!!editInvoice}><option value="">None</option>{appointments.filter(a => a.patient_id === form.patient_id).map(a => <option key={a.id} value={a.id}>{new Date(a.scheduled_at).toLocaleString()}</option>)}</select></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label required">Invoice Date</label><input type="date" className="form-input" value={form.invoice_date} onChange={e => setForm(f => ({ ...f, invoice_date: e.target.value }))} disabled={!!editInvoice} /></div>
                <div className="form-group"><label className="form-label required">Due Date</label><input type="date" className="form-input" value={form.due_date} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} /></div>
              </div>
              {!editInvoice && (
                <div className="form-group">
                  <label className="form-label required">Line Items</label>
                  {form.line_items.map((item, idx) => (
                    <div className="line-item-row" key={idx}>
                      <div className="form-group"><input className="form-input" placeholder="Description" value={item.description} onChange={e => updateLineItem(idx, 'description', e.target.value)} /></div>
                      <div className="form-group"><input className="form-input" placeholder="CPT Code" value={item.cpt_code || ''} onChange={e => updateLineItem(idx, 'cpt_code', e.target.value)} /></div>
                      <div className="form-group"><input type="number" className="form-input" placeholder="Qty" value={item.quantity} onChange={e => updateLineItem(idx, 'quantity', Number(e.target.value))} min={1} /></div>
                      <div className="form-group"><input type="number" className="form-input" placeholder="Price" value={item.unit_price} onChange={e => updateLineItem(idx, 'unit_price', Number(e.target.value))} min={0} step={0.01} /></div>
                      <button className="btn btn-secondary btn-sm" onClick={() => removeLineItem(idx)} disabled={form.line_items.length <= 1}>×</button>
                    </div>
                  ))}
                  <button className="btn btn-secondary btn-sm" onClick={addLineItem}>+ Add Item</button>
                </div>
              )}
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting} onClick={handleSubmit}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
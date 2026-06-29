import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_invoices, create_invoice, update_invoice, delete_invoice, list_patients, list_appointments } from '../api-client';
import type { InvoiceResponse, InvoiceCreate, InvoiceUpdate, InvoiceListParams, InvoiceStatus, PatientResponse, AppointmentResponse, LineItem } from '../types';
import { INVOICE_STATUS_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function InvoicesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [invoices, setInvoices] = useState<InvoiceResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<InvoiceListParams>({
    patient_id: searchParams.get('patient_id') || undefined,
    status: (searchParams.get('status') as InvoiceStatus) || undefined,
    date_from: '',
    date_to: '',
    page: 1,
    page_size: 20,
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editInvoice, setEditInvoice] = useState<InvoiceResponse | null>(null);
  const [form, setForm] = useState<InvoiceCreate>({
    patient_id: '', appointment_id: null, due_date: '', line_items: [{ description: '', quantity: 1, unit_price: 0 }], notes: '',
  });
  const [editForm, setEditForm] = useState<InvoiceUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [statusEditing, setStatusEditing] = useState<string | null>(null);

  const loadData = async (params: InvoiceListParams) => {
    setLoading(true);
    try {
      const res = await list_invoices(params);
      setInvoices(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadPatients = async () => {
    try {
      const res = await list_patients({ page_size: 100 });
      setPatients(res.items);
    } catch (e) {
      console.error(e);
    }
  };

  const loadAppointments = async (patientId: string) => {
    try {
      const res = await list_appointments({ patient_id: patientId, page_size: 100 });
      setAppointments(res.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { loadPatients(); }, []);

  const openCreate = () => {
    setEditInvoice(null);
    setForm({ patient_id: '', appointment_id: null, due_date: '', line_items: [{ description: '', quantity: 1, unit_price: 0 }], notes: '' });
    setAppointments([]);
    setModalOpen(true);
  };

  const openEdit = (inv: InvoiceResponse) => {
    setEditInvoice(inv);
    setEditForm({ status: inv.status, notes: inv.notes, due_date: inv.due_date });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editInvoice) {
        await update_invoice(editInvoice.id, editForm);
        setToast('Invoice updated');
      } else {
        await create_invoice(form);
        setToast('Invoice created');
      }
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (inv: InvoiceResponse) => {
    if (inv.status !== 'draft') {
      setToast('Only draft invoices can be deleted');
      return;
    }
    if (!window.confirm('Are you sure you want to delete this invoice?')) return;
    try {
      await delete_invoice(inv.id);
      setToast('Invoice deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleStatusChange = async (id: string, newStatus: InvoiceStatus) => {
    setStatusEditing(id);
    try {
      await update_invoice(id, { status: newStatus });
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setStatusEditing(null);
    }
  };

  const handlePatientChange = (patientId: string) => {
    setForm({ ...form, patient_id: patientId, appointment_id: null });
    if (patientId) loadAppointments(patientId);
    else setAppointments([]);
  };

  const addLineItem = () => {
    setForm({ ...form, line_items: [...form.line_items, { description: '', quantity: 1, unit_price: 0 }] });
  };

  const removeLineItem = (idx: number) => {
    setForm({ ...form, line_items: form.line_items.filter((_, i) => i !== idx) });
  };

  const updateLineItem = (idx: number, field: keyof Omit<LineItem, 'id' | 'total'>, value: string | number) => {
    const items = [...form.line_items];
    items[idx] = { ...items[idx], [field]: value };
    setForm({ ...form, line_items: items });
  };

  const formatCurrency = (val: number) => `$${val.toFixed(2)}`;
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  const columns: Column<InvoiceResponse>[] = [
    { key: 'invoice_number', header: 'Invoice #' },
    { key: 'patient_name', header: 'Patient' },
    { key: 'invoice_date', header: 'Invoice Date', render: (v) => formatDate(v as string) },
    { key: 'due_date', header: 'Due Date', render: (v) => formatDate(v as string) },
    { key: 'total_amount', header: 'Total', render: (v) => formatCurrency(v as number) },
    { key: 'balance_due', header: 'Balance Due', render: (v) => formatCurrency(v as number) },
    {
      key: 'status', header: 'Status', render: (v, row) => (
        <select className="inline-status-select" value={v as string} disabled={statusEditing === row.id}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => handleStatusChange(row.id, e.target.value as InvoiceStatus)}>
          {INVOICE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      )
    },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions" onClick={(e) => e.stopPropagation()}>
          <button className="icon-btn" onClick={() => navigate(`/invoices/${row.id}`)} title="View">👁️</button>
          <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
        </div>
      )
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h2>Invoices</h2>
        <button className="btn btn-primary" onClick={openCreate}>+ Create Invoice</button>
      </div>
      <div className="card">
        <div className="filters">
          <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value === '' ? undefined : (e.target.value as InvoiceStatus), page: 1 }))}>
            <option value="">All Status</option>
            {INVOICE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
          <input type="date" className="filter-input" value={filters.date_from || ''} onChange={(e) => setFilters((f) => ({ ...f, date_from: e.target.value, page: 1 }))} />
          <input type="date" className="filter-input" value={filters.date_to || ''} onChange={(e) => setFilters((f) => ({ ...f, date_to: e.target.value, page: 1 }))} />
        </div>
        <DataTable data={invoices} columns={columns} loading={loading} onRowClick={(row) => navigate(`/invoices/${row.id}`)} emptyMessage="No invoices found" />
        <div className="pagination">
          <div className="pagination-info">Showing {invoices.length} of {total} invoices</div>
          <div className="pagination-btns">
            <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>Previous</button>
            <span style={{ padding: '0 0.5rem' }}>Page {page} of {totalPages}</span>
            <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editInvoice ? 'Edit Invoice' : 'Create Invoice'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              {editInvoice ? (
                <>
                  <div className="form-group">
                    <label>Status</label>
                    <select value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as InvoiceStatus })}>
                      {INVOICE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Due Date</label>
                    <input type="date" value={editForm.due_date || ''} onChange={(e) => setEditForm({ ...editForm, due_date: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label>Notes</label>
                    <textarea value={editForm.notes || ''} onChange={(e) => setEditForm({ ...editForm, notes: e.target.value || null })} />
                  </div>
                </>
              ) : (
                <>
                  <div className="form-group">
                    <label>Patient <span className="required">*</span></label>
                    <select value={form.patient_id} onChange={(e) => handlePatientChange(e.target.value)} required>
                      <option value="">Select Patient</option>
                      {patients.map((p) => <option key={p.id} value={p.id}>{p.first_name} {p.last_name} ({p.mrn})</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Appointment (optional)</label>
                    <select value={form.appointment_id || ''} onChange={(e) => setForm({ ...form, appointment_id: e.target.value || null })}>
                      <option value="">None</option>
                      {appointments.map((a) => <option key={a.id} value={a.id}>{new Date(a.appointment_datetime).toLocaleDateString()} - {a.doctor_name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Due Date <span className="required">*</span></label>
                    <input type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} required />
                  </div>
                  <div className="form-group">
                    <label>Line Items <span className="required">*</span></label>
                    {form.line_items.map((item, idx) => (
                      <div key={idx} className="line-item-row">
                        <div className="form-group desc">
                          <input type="text" placeholder="Description" value={item.description} onChange={(e) => updateLineItem(idx, 'description', e.target.value)} required />
                        </div>
                        <div className="form-group">
                          <input type="text" placeholder="CPT Code" value={item.cpt_code || ''} onChange={(e) => updateLineItem(idx, 'cpt_code', e.target.value)} />
                        </div>
                        <div className="form-group">
                          <input type="number" placeholder="Qty" min="1" value={item.quantity} onChange={(e) => updateLineItem(idx, 'quantity', Number(e.target.value))} required />
                        </div>
                        <div className="form-group">
                          <input type="number" placeholder="Price" min="0" step="0.01" value={item.unit_price} onChange={(e) => updateLineItem(idx, 'unit_price', Number(e.target.value))} required />
                        </div>
                        {form.line_items.length > 1 && (
                          <button type="button" className="btn btn-danger btn-sm remove-btn" onClick={() => removeLineItem(idx)}>✕</button>
                        )}
                      </div>
                    ))}
                    <button type="button" className="btn btn-secondary btn-sm" onClick={addLineItem}>+ Add Line Item</button>
                  </div>
                  <div className="form-group">
                    <label>Notes</label>
                    <textarea value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value || null })} />
                  </div>
                </>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}
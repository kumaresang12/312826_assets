import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_invoices, list_patients, list_appointments, create_invoice, update_invoice, delete_invoice, get_invoice } from '../api-client';
import { InvoiceResponse, InvoiceCreate, InvoiceUpdate, InvoiceListParams, InvoiceItem, PatientResponse, AppointmentResponse, INVOICE_STATUS_OPTIONS, InvoiceStatus } from '../types';

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatCurrency(val: number): string {
  return '$' + val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function statusPillClass(s: InvoiceStatus): string {
  if (s === 'pending') return 'pill pill-yellow';
  if (s === 'paid') return 'pill pill-green';
  if (s === 'overdue') return 'pill pill-red';
  return 'pill pill-gray';
}

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<InvoiceResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<InvoiceListParams>({ page: 1, page_size: 20 });
  const [totalPages, setTotalPages] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [viewInvoice, setViewInvoice] = useState<InvoiceResponse | null>(null);
  const [editInvoice, setEditInvoice] = useState<InvoiceResponse | null>(null);
  const [form, setForm] = useState<InvoiceCreate>({ patient_id: '', issue_date: '', due_date: '', items: [{ description: '', quantity: 1, unit_price: 0 }] });
  const [submitting, setSubmitting] = useState(false);

  const loadData = async (params: InvoiceListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_invoices(params);
      setInvoices(res.items);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadDropdowns = async () => {
    try {
      const pRes = await list_patients({ page_size: 100 });
      setPatients(pRes.items);
    } catch (e) {
      console.error(e);
    }
  };

  const loadAppointmentsForPatient = async (patientId: string) => {
    if (!patientId) {
      setAppointments([]);
      return;
    }
    try {
      const aRes = await list_appointments({ patient_id: patientId, page_size: 100 });
      setAppointments(aRes.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadDropdowns();
  }, []);

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handleFilterChange = (key: keyof InvoiceListParams, value: string) => {
    setFilters(f => ({ ...f, [key]: value || undefined, page: 1 }));
  };

  const today = new Date().toISOString().split('T')[0];

  const openCreate = () => {
    setEditInvoice(null);
    setForm({ patient_id: '', issue_date: today, due_date: '', items: [{ description: '', quantity: 1, unit_price: 0 }] });
    setAppointments([]);
    setModalOpen(true);
  };

  const openEdit = (inv: InvoiceResponse) => {
    setEditInvoice(inv);
    setForm({
      patient_id: inv.patient_id,
      appointment_id: inv.appointment_id,
      issue_date: inv.issue_date,
      due_date: inv.due_date,
      items: inv.items.map(i => ({ description: i.description, quantity: i.quantity, unit_price: i.unit_price })),
      notes: inv.notes,
      status: inv.status,
    });
    loadAppointmentsForPatient(inv.patient_id);
    setModalOpen(true);
  };

  const openView = async (id: string) => {
    try {
      const inv = await get_invoice(id);
      setViewInvoice(inv);
      setViewModalOpen(true);
    } catch (e) {
      showToast((e as Error).message);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editInvoice) {
        const updateData: InvoiceUpdate = {
          issue_date: form.issue_date,
          due_date: form.due_date,
          items: form.items,
          notes: form.notes,
          status: form.status,
        };
        await update_invoice(editInvoice.id, updateData);
        showToast('Invoice updated');
      } else {
        await create_invoice(form);
        showToast('Invoice created');
      }
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this invoice?')) return;
    try {
      await delete_invoice(id);
      showToast('Invoice deleted');
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message);
    }
  };

  const handleStatusChange = async (id: string, status: InvoiceStatus) => {
    try {
      await update_invoice(id, { status });
      loadData(filters);
      showToast('Status updated');
    } catch (e) {
      showToast((e as Error).message);
    }
  };

  const addItem = () => {
    setForm(f => ({ ...f, items: [...f.items, { description: '', quantity: 1, unit_price: 0 }] }));
  };

  const removeItem = (idx: number) => {
    setForm(f => ({ ...f, items: f.items.filter((_, i) => i !== idx) }));
  };

  const updateItem = (idx: number, field: keyof Omit<InvoiceItem, 'line_total'>, value: string | number) => {
    setForm(f => ({
      ...f,
      items: f.items.map((item, i) => i === idx ? { ...item, [field]: value } : item)
    }));
  };

  const handlePatientChange = (patientId: string) => {
    setForm(f => ({ ...f, patient_id: patientId, appointment_id: undefined }));
    loadAppointmentsForPatient(patientId);
  };

  const columns: Column<InvoiceResponse>[] = [
    { key: 'invoice_number', header: 'Invoice #' },
    { key: 'patient_name', header: 'Patient' },
    { key: 'issue_date', header: 'Issue Date', render: (v) => formatDate(String(v)) },
    { key: 'due_date', header: 'Due Date', render: (v) => formatDate(String(v)) },
    { key: 'total_amount', header: 'Total', render: (v) => formatCurrency(Number(v)) },
    {
      key: 'status', header: 'Status', render: (v, row) => (
        <select className="inline-select" value={String(v)} onChange={e => handleStatusChange(row.id, e.target.value as InvoiceStatus)}>
          {INVOICE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      )
    },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions">
          <button className="action-btn view" onClick={() => openView(row.id)} title="View">👁️</button>
          <button className="action-btn edit" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="action-btn delete" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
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
      {error && <div className="error">{error}</div>}
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Patient</label>
          <select className="filter-select" onChange={e => handleFilterChange('patient_id', e.target.value)}>
            <option value="">All</option>
            {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" onChange={e => handleFilterChange('status', e.target.value)}>
            <option value="">All</option>
            {INVOICE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Date From</label>
          <input type="date" className="filter-input" onChange={e => handleFilterChange('date_from', e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Date To</label>
          <input type="date" className="filter-input" onChange={e => handleFilterChange('date_to', e.target.value)} />
        </div>
      </div>
      <div className="card">
        <DataTable data={invoices} columns={columns} loading={loading} emptyMessage="No invoices found" />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="page-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
            {Array.from({ length: totalPages }, (_, i) => (
              <button key={i + 1} className={`page-btn ${filters.page === i + 1 ? 'active' : ''}`} onClick={() => setFilters(f => ({ ...f, page: i + 1 }))}>{i + 1}</button>
            ))}
            <button className="page-btn" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '700px' }}>
            <div className="modal-header">
              <h2 className="modal-title">{editInvoice ? 'Edit Invoice' : 'Create Invoice'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {!editInvoice && (
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label required">Patient</label>
                      <select className="form-select" value={form.patient_id} onChange={e => handlePatientChange(e.target.value)} required>
                        <option value="">Select patient...</option>
                        {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Appointment</label>
                      <select className="form-select" value={form.appointment_id || ''} onChange={e => setForm(f => ({ ...f, appointment_id: e.target.value || undefined }))}>
                        <option value="">None</option>
                        {appointments.map(a => <option key={a.id} value={a.id}>{formatDate(a.appointment_date)} - {a.reason}</option>)}
                      </select>
                    </div>
                  </div>
                )}
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">Issue Date</label>
                    <input type="date" className="form-input" value={form.issue_date} onChange={e => setForm(f => ({ ...f, issue_date: e.target.value }))} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Due Date</label>
                    <input type="date" className="form-input" value={form.due_date} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} required />
                  </div>
                </div>
                {editInvoice && (
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={form.status || 'pending'} onChange={e => setForm(f => ({ ...f, status: e.target.value as InvoiceStatus }))}>
                      {INVOICE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label required">Items</label>
                  <table className="items-table">
                    <thead>
                      <tr>
                        <th>Description</th>
                        <th style={{ width: '80px' }}>Qty</th>
                        <th style={{ width: '100px' }}>Unit Price</th>
                        <th style={{ width: '100px' }}>Total</th>
                        <th style={{ width: '50px' }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {form.items.map((item, idx) => (
                        <tr key={idx}>
                          <td><input type="text" value={item.description} onChange={e => updateItem(idx, 'description', e.target.value)} required /></td>
                          <td><input type="number" min="1" value={item.quantity} onChange={e => updateItem(idx, 'quantity', parseInt(e.target.value) || 1)} required /></td>
                          <td><input type="number" min="0" step="0.01" value={item.unit_price} onChange={e => updateItem(idx, 'unit_price', parseFloat(e.target.value) || 0)} required /></td>
                          <td>{formatCurrency(item.quantity * item.unit_price)}</td>
                          <td>{form.items.length > 1 && <button type="button" className="remove-item-btn" onClick={() => removeItem(idx)}>×</button>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <button type="button" className="btn btn-secondary btn-sm add-item-btn" onClick={addItem}>+ Add Item</button>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {viewModalOpen && viewInvoice && (
        <div className="modal-overlay" onClick={() => setViewModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <h2 className="modal-title">Invoice {viewInvoice.invoice_number}</h2>
              <button className="modal-close" onClick={() => setViewModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <p><strong>Patient:</strong> {viewInvoice.patient_name}</p>
              <p><strong>Issue Date:</strong> {formatDate(viewInvoice.issue_date)}</p>
              <p><strong>Due Date:</strong> {formatDate(viewInvoice.due_date)}</p>
              <p><strong>Status:</strong> <span className={statusPillClass(viewInvoice.status)}>{viewInvoice.status}</span></p>
              <table className="items-table" style={{ marginTop: '16px' }}>
                <thead>
                  <tr><th>Description</th><th>Qty</th><th>Unit Price</th><th>Total</th></tr>
                </thead>
                <tbody>
                  {viewInvoice.items.map((item, idx) => (
                    <tr key={idx}>
                      <td>{item.description}</td>
                      <td>{item.quantity}</td>
                      <td>{formatCurrency(item.unit_price)}</td>
                      <td>{formatCurrency(item.line_total || item.quantity * item.unit_price)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div style={{ marginTop: '16px', textAlign: 'right' }}>
                <p><strong>Subtotal:</strong> {formatCurrency(viewInvoice.subtotal)}</p>
                <p><strong>Tax:</strong> {formatCurrency(viewInvoice.tax_amount)}</p>
                <p style={{ fontSize: '18px' }}><strong>Total:</strong> {formatCurrency(viewInvoice.total_amount)}</p>
              </div>
              {viewInvoice.notes && <p style={{ marginTop: '16px' }}><strong>Notes:</strong> {viewInvoice.notes}</p>}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setViewModalOpen(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
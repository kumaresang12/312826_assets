import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { Invoice, CreateInvoiceRequest, UpdateInvoiceRequest, InvoiceListParams, Patient, INVOICE_STATUS_OPTIONS } from '../types'
import { get_invoices, create_invoice, update_invoice, get_patients } from '../api-client'

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const [filters, setFilters] = useState<InvoiceListParams>({});
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);
  const [formData, setFormData] = useState<CreateInvoiceRequest>({
    patient_id: '',
    due_date: '',
    description: '',
    subtotal: 0,
    tax_amount: 0,
    insurance_coverage: 0,
  });

  useEffect(() => {
    const newFilters = { ...filters };
    if (selectedStatuses.length > 0) {
      newFilters.status = selectedStatuses;
    } else {
      delete newFilters.status;
    }
    setFilters(newFilters);
  }, [selectedStatuses]);

  useEffect(() => {
    loadInvoices();
    loadPatients();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadInvoices = async () => {
    setLoading(true);
    try {
      const response = await get_invoices(filters);
      setInvoices(response.data);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadPatients = async () => {
    try {
      const response = await get_patients();
      setPatients(response.data);
    } catch (err) {
      console.error('Failed to load patients:', err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingInvoice) {
        const updated = await update_invoice(editingInvoice.id, formData as UpdateInvoiceRequest);
        setInvoices(prev => prev.map(i => i.id === updated.id ? updated : i));
        setToast('Invoice updated successfully');
      } else {
        const created = await create_invoice(formData);
        setInvoices(prev => [...prev, created]);
        setToast('Invoice created successfully');
      }
      setShowModal(false);
      setEditingInvoice(null);
      resetForm();
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = (invoice: Invoice) => {
    setEditingInvoice(invoice);
    setFormData({
      patient_id: invoice.patient_id,
      due_date: invoice.due_date,
      description: invoice.description,
      subtotal: invoice.subtotal,
      tax_amount: invoice.tax_amount,
      insurance_coverage: invoice.insurance_coverage || 0,
    });
    setShowModal(true);
  };

  const handleStatusUpdate = async (invoice: Invoice, newStatus: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled') => {
    try {
      const updated = await update_invoice(invoice.id, { status: newStatus });
      setInvoices(prev => prev.map(i => i.id === updated.id ? updated : i));
      setToast('Status updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleStatusFilterChange = (status: string, checked: boolean) => {
    setSelectedStatuses(prev =>
      checked ? [...prev, status] : prev.filter(s => s !== status)
    );
  };

  const resetForm = () => {
    setFormData({
      patient_id: '',
      due_date: '',
      description: '',
      subtotal: 0,
      tax_amount: 0,
      insurance_coverage: 0,
    });
  };

  const formatCurrency = (amount: number) => `$${amount.toFixed(2)}`;

  const columns: Column<Invoice>[] = [
    { key: 'invoice_number', header: 'Invoice #' },
    { key: 'patient_name', header: 'Patient' },
    {
      key: 'issue_date',
      header: 'Issue Date',
      render: (value) => new Date(String(value)).toLocaleDateString(),
    },
    {
      key: 'due_date',
      header: 'Due Date',
      render: (value) => new Date(String(value)).toLocaleDateString(),
    },
    {
      key: 'total_amount',
      header: 'Total',
      render: (value) => formatCurrency(Number(value)),
    },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          value={String(value)}
          onChange={(e) => handleStatusUpdate(row, e.target.value as 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled')}
          className={`status-pill status-${value}`}
        >
          {INVOICE_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      ),
    },
    {
      key: 'is_overdue',
      header: 'Overdue',
      render: (value) => value ? <span className="badge">OVERDUE</span> : null,
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-sm" onClick={() => handleEdit(row)}>Edit</button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Billing</h1>
        <button className="btn" onClick={() => setShowModal(true)}>+ Add Invoice</button>
      </div>

      <div className="card">
        <div className="filters">
          <div className="form-group">
            <select
              className="form-select"
              value={filters.patient_id || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, patient_id: e.target.value || undefined }))}
            >
              <option value="">All Patients</option>
              {patients.map(patient => (
                <option key={patient.id} value={patient.id}>
                  {patient.last_name}, {patient.first_name} ({patient.patient_number})
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <div className="checkbox-group">
              {INVOICE_STATUS_OPTIONS.map(status => (
                <div key={status} className="checkbox-item">
                  <input
                    type="checkbox"
                    className="checkbox"
                    checked={selectedStatuses.includes(status)}
                    onChange={(e) => handleStatusFilterChange(status, e.target.checked)}
                  />
                  <label>{status}</label>
                </div>
              ))}
            </div>
          </div>
        </div>

        {error && <div className="error">{error}</div>}
        {loading ? (
          <div className="loading">Loading invoices...</div>
        ) : (
          <DataTable data={invoices} columns={columns} emptyMessage="No invoices found" />
        )}
      </div>

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">{editingInvoice ? 'Edit Invoice' : 'Create Invoice'}</h2>
              <button className="modal-close" onClick={() => { setShowModal(false); setEditingInvoice(null); resetForm(); }}>×</button>
            </div>
            <form onSubmit={handleSubmit} className="modal-form">
              <div className="form-group">
                <label className="form-label">Patient *</label>
                <select
                  className="form-select"
                  value={formData.patient_id}
                  onChange={(e) => setFormData(prev => ({ ...prev, patient_id: e.target.value }))}
                  required
                >
                  <option value="">Select Patient</option>
                  {patients.map(patient => (
                    <option key={patient.id} value={patient.id}>
                      {patient.last_name}, {patient.first_name} ({patient.patient_number})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date *</label>
                <input
                  type="date"
                  className="form-input"
                  value={formData.due_date}
                  onChange={(e) => setFormData(prev => ({ ...prev, due_date: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description *</label>
                <textarea
                  className="form-textarea"
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Subtotal *</label>
                <input
                  type="number"
                  className="form-input"
                  value={formData.subtotal}
                  onChange={(e) => setFormData(prev => ({ ...prev, subtotal: Number(e.target.value) }))}
                  min="0"
                  step="0.01"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Tax Amount *</label>
                <input
                  type="number"
                  className="form-input"
                  value={formData.tax_amount}
                  onChange={(e) => setFormData(prev => ({ ...prev, tax_amount: Number(e.target.value) }))}
                  min="0"
                  step="0.01"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Insurance Coverage</label>
                <input
                  type="number"
                  className="form-input"
                  value={formData.insurance_coverage}
                  onChange={(e) => setFormData(prev => ({ ...prev, insurance_coverage: Number(e.target.value) }))}
                  min="0"
                  step="0.01"
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => { setShowModal(false); setEditingInvoice(null); resetForm(); }}>Cancel</button>
                <button type="submit" className="btn">{editingInvoice ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">{toast}</div>
      )}
    </div>
  );
}
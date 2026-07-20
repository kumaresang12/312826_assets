import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_invoices, create_invoice, update_invoice } from '../api-client'
import type { InvoiceResponse, InvoiceRequest, InvoiceListParams } from '../types'
import { INVOICE_STATUS_OPTIONS } from '../types'

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<InvoiceResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<InvoiceListParams>({})
  const [showModal, setShowModal] = useState(false)
  const [editingInvoice, setEditingInvoice] = useState<InvoiceResponse | null>(null)
  const [form, setForm] = useState<InvoiceRequest>({
    patient_id: '',
    appointment_id: '',
    description: '',
    amount: 0,
    due_date: '',
    status: 'draft',
    notes: ''
  })
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const loadInvoices = async (params: InvoiceListParams = {}) => {
    try {
      setLoading(true)
      setError(null)
      const response = await get_invoices(params)
      setInvoices(response.data)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadInvoices(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof InvoiceListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const submitForm = {
        ...form,
        appointment_id: form.appointment_id || null
      }
      
      if (editingInvoice) {
        const updated = await update_invoice(editingInvoice.id, submitForm)
        setInvoices(prev => prev.map(i => i.id === updated.id ? updated : i))
        setToast('Invoice updated successfully')
      } else {
        const created = await create_invoice(submitForm)
        setInvoices(prev => [created, ...prev])
        setToast('Invoice created successfully')
      }
      setShowModal(false)
      setEditingInvoice(null)
      setForm({
        patient_id: '',
        appointment_id: '',
        description: '',
        amount: 0,
        due_date: '',
        status: 'draft',
        notes: ''
      })
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = (invoice: InvoiceResponse) => {
    setEditingInvoice(invoice)
    setForm({
      patient_id: invoice.patient_id,
      appointment_id: invoice.appointment_id || '',
      description: invoice.description,
      amount: invoice.amount,
      due_date: invoice.due_date,
      status: invoice.status,
      notes: invoice.notes || ''
    })
    setShowModal(true)
  }

  const handleStatusChange = async (invoice: InvoiceResponse, newStatus: string) => {
    try {
      const updated = await update_invoice(invoice.id, {
        patient_id: invoice.patient_id,
        appointment_id: invoice.appointment_id,
        description: invoice.description,
        amount: invoice.amount,
        due_date: invoice.due_date,
        status: newStatus as any,
        notes: invoice.notes
      })
      setInvoices(prev => prev.map(i => i.id === updated.id ? updated : i))
      setToast('Status updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const columns: Column<InvoiceResponse>[] = [
    { key: 'invoice_number', header: 'Invoice Number' },
    { key: 'patient_name', header: 'Patient Name' },
    { key: 'description', header: 'Description' },
    {
      key: 'amount',
      header: 'Amount',
      render: (value) => `$${Number(value).toFixed(2)}`
    },
    { key: 'due_date', header: 'Due Date' },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          value={String(value)}
          onChange={(e) => handleStatusChange(row, e.target.value)}
          className={`status-pill status-${value}`}
        >
          {INVOICE_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    {
      key: 'is_overdue',
      header: 'Overdue Flag',
      render: (value) => value ? <span className="badge badge-error">Overdue</span> : null
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button onClick={() => handleEdit(row)} className="btn btn-sm btn-secondary">
          Edit
        </button>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Invoices</h1>
        <button onClick={() => setShowModal(true)} className="btn btn-primary">
          + Create Invoice
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Patient ID</label>
          <input
            type="text"
            className="input"
            placeholder="Patient ID"
            value={filters.patient_id || ''}
            onChange={(e) => handleFilterChange('patient_id', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All</option>
            {INVOICE_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Date From</label>
          <input
            type="date"
            className="input"
            value={filters.date_from || ''}
            onChange={(e) => handleFilterChange('date_from', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Date To</label>
          <input
            type="date"
            className="input"
            value={filters.date_to || ''}
            onChange={(e) => handleFilterChange('date_to', e.target.value)}
          />
        </div>
      </div>

      <DataTable
        data={invoices}
        columns={columns}
        loading={loading}
        error={error}
        emptyMessage="No invoices found"
      />

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingInvoice ? 'Edit Invoice' : 'Create New Invoice'}
              </h2>
              <button onClick={() => setShowModal(false)} className="modal-close">×</button>
            </div>
            <div className="modal-body">
              <form onSubmit={handleSubmit}>
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label required">Patient ID</label>
                    <input
                      type="text"
                      className="input"
                      required
                      value={form.patient_id}
                      onChange={(e) => setForm(prev => ({ ...prev, patient_id: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Appointment ID</label>
                    <input
                      type="text"
                      className="input"
                      value={form.appointment_id || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, appointment_id: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Amount</label>
                    <input
                      type="number"
                      className="input"
                      required
                      min="0"
                      step="0.01"
                      value={form.amount}
                      onChange={(e) => setForm(prev => ({ ...prev, amount: Number(e.target.value) }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Due Date</label>
                    <input
                      type="date"
                      className="input"
                      required
                      value={form.due_date}
                      onChange={(e) => setForm(prev => ({ ...prev, due_date: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="select"
                      value={form.status}
                      onChange={(e) => setForm(prev => ({ ...prev, status: e.target.value as any }))}
                    >
                      {INVOICE_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label required">Description</label>
                    <textarea
                      className="textarea"
                      required
                      value={form.description}
                      onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                    />
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Notes</label>
                    <textarea
                      className="textarea"
                      value={form.notes || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, notes: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="form-actions">
                  <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" disabled={submitting} className="btn btn-primary">
                    {submitting ? 'Saving...' : editingInvoice ? 'Update' : 'Create'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}
import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_bills, create_bill, update_bill, delete_bill } from '../api-client'
import type { BillResponse, BillRequest, BillListParams, BillStatus } from '../types'
import { BILL_STATUS_OPTIONS } from '../types'

function BillsPage() {
  const [bills, setBills] = useState<BillResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<BillListParams>({})
  const [modalOpen, setModalOpen] = useState(false)
  const [editingBill, setEditingBill] = useState<BillResponse | null>(null)
  const [formData, setFormData] = useState<BillRequest>({
    patient_name: '',
    patient_email: '',
    patient_phone: '',
    services: '',
    amount: 0,
    due_date: '',
    status: 'draft',
    notes: ''
  })
  const [submitting, setSubmitting] = useState(false)
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null)
  const [selectedStatuses, setSelectedStatuses] = useState<BillStatus[]>([])

  const loadBills = async (params: BillListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_bills(params)
      setBills(response.bills)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadBills(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof BillListParams, value: string) => {
    if (key === 'search') {
      if (searchDebounce) clearTimeout(searchDebounce)
      setSearchDebounce(setTimeout(() => {
        setFilters(prev => ({ ...prev, [key]: value || undefined }))
      }, 300))
    } else {
      setFilters(prev => ({ ...prev, [key]: value || undefined }))
    }
  }

  const handleStatusFilterChange = (status: BillStatus, checked: boolean) => {
    const newStatuses = checked 
      ? [...selectedStatuses, status]
      : selectedStatuses.filter(s => s !== status)
    setSelectedStatuses(newStatuses)
    setFilters(prev => ({ ...prev, status: newStatuses.length > 0 ? newStatuses : undefined }))
  }

  const openCreateModal = () => {
    setFormData({
      patient_name: '',
      patient_email: '',
      patient_phone: '',
      services: '',
      amount: 0,
      due_date: '',
      status: 'draft',
      notes: ''
    })
    setEditingBill(null)
    setModalOpen(true)
  }

  const openEditModal = (bill: BillResponse) => {
    setFormData({
      patient_name: bill.patient_name,
      patient_email: bill.patient_email,
      patient_phone: bill.patient_phone,
      services: bill.services,
      amount: bill.amount,
      due_date: bill.due_date,
      status: bill.status,
      notes: bill.notes
    })
    setEditingBill(bill)
    setModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      if (editingBill) {
        const updated = await update_bill(editingBill.id, formData)
        setBills(prev => prev.map(b => b.id === editingBill.id ? updated : b))
        setToast('Bill updated successfully')
      } else {
        const created = await create_bill(formData)
        setBills(prev => [...prev, created])
        setToast('Bill created successfully')
      }
      setModalOpen(false)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this bill?')) return
    try {
      await delete_bill(id)
      setBills(prev => prev.filter(b => b.id !== id))
      setToast('Bill deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleStatusChange = async (bill: BillResponse, newStatus: BillStatus) => {
    try {
      const updated = await update_bill(bill.id, { ...bill, status: newStatus })
      setBills(prev => prev.map(b => b.id === bill.id ? updated : b))
      setToast('Status updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount)
  }

  const columns: Column<BillResponse>[] = [
    { key: 'bill_number', header: 'Bill Number' },
    { key: 'patient_name', header: 'Patient Name' },
    { key: 'services', header: 'Services' },
    {
      key: 'amount',
      header: 'Amount',
      render: (value) => <span className="currency">{formatCurrency(Number(value))}</span>
    },
    {
      key: 'due_date',
      header: 'Due Date',
      render: (value) => value ? new Date(String(value)).toLocaleDateString() : ''
    },
    {
      key: 'status',
      header: 'Status',
      render: (_, row) => (
        <div>
          <select
            className={`status-pill status-${row.status}`}
            value={row.status}
            onChange={(e) => handleStatusChange(row, e.target.value as BillStatus)}
          >
            {BILL_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
          {row.is_overdue && <span className="overdue-badge">OVERDUE</span>}
        </div>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button className="icon-btn" onClick={() => openEditModal(row)}>✏️</button>
          <button className="icon-btn" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Billing</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>
          + Create Bill
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="filters">
        <input
          type="text"
          placeholder="Search by patient name or bill number..."
          className="filter-input"
          onChange={(e) => handleFilterChange('search', e.target.value)}
        />
        <input
          type="date"
          className="filter-input"
          placeholder="From Date"
          onChange={(e) => handleFilterChange('date_from', e.target.value)}
        />
        <input
          type="date"
          className="filter-input"
          placeholder="To Date"
          onChange={(e) => handleFilterChange('date_to', e.target.value)}
        />
      </div>

      <div className="filter-checkboxes">
        {BILL_STATUS_OPTIONS.map(status => (
          <div key={status} className="checkbox-group">
            <input
              type="checkbox"
              id={`status-${status}`}
              checked={selectedStatuses.includes(status)}
              onChange={(e) => handleStatusFilterChange(status, e.target.checked)}
            />
            <label htmlFor={`status-${status}`}>{status}</label>
          </div>
        ))}
      </div>

      <DataTable
        data={bills}
        columns={columns}
        loading={loading}
        emptyMessage="No bills found"
      />

      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingBill ? 'Edit Bill' : 'Create Bill'}
              </h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Patient Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.patient_name}
                  onChange={(e) => setFormData(prev => ({ ...prev, patient_name: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Patient Email</label>
                <input
                  type="email"
                  className="form-input"
                  value={formData.patient_email}
                  onChange={(e) => setFormData(prev => ({ ...prev, patient_email: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Patient Phone</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.patient_phone}
                  onChange={(e) => setFormData(prev => ({ ...prev, patient_phone: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Services *</label>
                <textarea
                  className="form-textarea"
                  value={formData.services}
                  onChange={(e) => setFormData(prev => ({ ...prev, services: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Amount *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  className="form-input"
                  value={formData.amount}
                  onChange={(e) => setFormData(prev => ({ ...prev, amount: Number(e.target.value) }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={formData.due_date}
                  onChange={(e) => setFormData(prev => ({ ...prev, due_date: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={formData.status}
                  onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value as BillStatus }))}
                >
                  {BILL_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea
                  className="form-textarea"
                  value={formData.notes}
                  onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : (editingBill ? 'Update' : 'Create')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  )
}

export default BillsPage
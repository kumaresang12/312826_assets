import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_bills, create_bill, update_bill, delete_bill, get_patients } from '../api-client'
import type { BillResponse, BillRequest, BillsListParams, PatientResponse } from '../types'
import { BILL_STATUS_OPTIONS } from '../types'

export default function BillsPage() {
  const [bills, setBills] = useState<BillResponse[]>([])
  const [patients, setPatients] = useState<PatientResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<BillsListParams>({})
  const [showModal, setShowModal] = useState(false)
  const [editingBill, setEditingBill] = useState<BillResponse | null>(null)
  const [form, setForm] = useState<BillRequest>({
    patient_id: '',
    amount: 0,
    description: '',
    service_date: '',
    due_date: '',
    status: 'pending'
  })
  const [pagination, setPagination] = useState({ total: 0, page: 1, page_size: 20 })
  const [toast, setToast] = useState<string | null>(null)
  const [patientSearch, setPatientSearch] = useState('')
  const [showPatientDropdown, setShowPatientDropdown] = useState(false)

  useEffect(() => {
    loadBills()
    loadPatients()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadBills = async () => {
    try {
      setLoading(true)
      const response = await get_bills(filters)
      setBills(response.bills)
      setPagination({ total: response.total, page: response.page, page_size: response.page_size })
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadPatients = async () => {
    try {
      const response = await get_patients({ page_size: 100 })
      setPatients(response.patients)
    } catch (err) {
      console.error('Failed to load patients:', err)
    }
  }

  const getPatientName = (patientId: string) => {
    const patient = patients.find(p => p.id === patientId)
    return patient ? `${patient.first_name} ${patient.last_name}` : 'Unknown Patient'
  }

  const filteredPatients = patients.filter(p => 
    `${p.first_name} ${p.last_name}`.toLowerCase().includes(patientSearch.toLowerCase())
  )

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (editingBill) {
        await update_bill(editingBill.id, form)
        setToast('Bill updated successfully')
      } else {
        await create_bill(form)
        setToast('Bill created successfully')
      }
      setShowModal(false)
      setEditingBill(null)
      loadBills()
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEdit = (bill: BillResponse) => {
    setEditingBill(bill)
    setForm({
      patient_id: bill.patient_id,
      amount: bill.amount,
      description: bill.description,
      service_date: bill.service_date || '',
      due_date: bill.due_date || '',
      status: bill.status
    })
    const patient = patients.find(p => p.id === bill.patient_id)
    setPatientSearch(patient ? `${patient.first_name} ${patient.last_name}` : '')
    setShowModal(true)
  }

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this bill?')) {
      try {
        await delete_bill(id)
        setToast('Bill deleted successfully')
        loadBills()
      } catch (err) {
        setToast((err as Error).message)
      }
    }
  }

  const openCreateModal = () => {
    setEditingBill(null)
    setForm({
      patient_id: '',
      amount: 0,
      description: '',
      service_date: '',
      due_date: '',
      status: 'pending'
    })
    setPatientSearch('')
    setShowModal(true)
  }

  const selectPatient = (patient: PatientResponse) => {
    setForm({ ...form, patient_id: patient.id })
    setPatientSearch(`${patient.first_name} ${patient.last_name}`)
    setShowPatientDropdown(false)
  }

  const columns: Column<BillResponse>[] = [
    { key: 'bill_number', header: 'Bill Number' },
    { 
      key: 'patient_id', 
      header: 'Patient',
      render: (value) => getPatientName(String(value))
    },
    { 
      key: 'amount', 
      header: 'Amount',
      render: (value) => formatCurrency(Number(value))
    },
    { key: 'description', header: 'Description' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    },
    { key: 'due_date', header: 'Due Date' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button 
            className="btn btn-sm btn-primary" 
            onClick={() => handleEdit(row)}
          >
            Edit
          </button>
          <button 
            className="btn btn-sm btn-danger" 
            onClick={() => handleDelete(row.id)}
          >
            Delete
          </button>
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

      <div className="filters-section">
        <div className="filters-grid">
          <div className="form-group">
            <label className="form-label">Patient Search</label>
            <input
              type="text"
              className="form-input"
              placeholder="Search by patient..."
              onChange={(e) => setFilters({ ...filters, patient_id: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              className="form-select"
              onChange={(e) => setFilters({ ...filters, status: e.target.value as any })}
            >
              <option value="">All Statuses</option>
              {BILL_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Date From</label>
            <input
              type="date"
              className="form-input"
              onChange={(e) => setFilters({ ...filters, date_from: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Date To</label>
            <input
              type="date"
              className="form-input"
              onChange={(e) => setFilters({ ...filters, date_to: e.target.value })}
            />
          </div>
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Bills & Invoices</h2>
        </div>
        <div className="card-body">
          <DataTable
            data={bills}
            columns={columns}
            loading={loading}
            emptyMessage="No bills found. Create a new bill to get started."
          />
          
          {bills.length > 0 && (
            <div className="pagination">
              <button 
                className="btn btn-secondary" 
                disabled={pagination.page <= 1}
                onClick={() => setFilters({ ...filters, page: pagination.page - 1 })}
              >
                Previous
              </button>
              <span className="pagination-info">
                Page {pagination.page} of {Math.ceil(pagination.total / pagination.page_size)}
              </span>
              <button 
                className="btn btn-secondary"
                disabled={pagination.page >= Math.ceil(pagination.total / pagination.page_size)}
                onClick={() => setFilters({ ...filters, page: pagination.page + 1 })}
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingBill ? 'Edit Bill' : 'Create New Bill'}
              </h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Patient *</label>
                    <div className="search-dropdown">
                      <input
                        type="text"
                        className="form-input"
                        placeholder="Search patient..."
                        value={patientSearch}
                        onChange={(e) => setPatientSearch(e.target.value)}
                        onFocus={() => setShowPatientDropdown(true)}
                        required
                      />
                      {showPatientDropdown && filteredPatients.length > 0 && (
                        <div className="search-results">
                          {filteredPatients.slice(0, 5).map(patient => (
                            <div
                              key={patient.id}
                              className="search-result"
                              onClick={() => selectPatient(patient)}
                            >
                              {patient.first_name} {patient.last_name} - {patient.email}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Amount *</label>
                    <input
                      type="number"
                      step="0.01"
                      className="form-input"
                      required
                      value={form.amount}
                      onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Service Date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={form.service_date}
                      onChange={(e) => setForm({ ...form, service_date: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Due Date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={form.due_date}
                      onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={form.status}
                      onChange={(e) => setForm({ ...form, status: e.target.value as any })}
                    >
                      {BILL_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group" style={{ gridColumn: 'span 2' }}>
                    <label className="form-label">Description *</label>
                    <textarea
                      className="form-textarea"
                      required
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingBill ? 'Update' : 'Create'} Bill
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}
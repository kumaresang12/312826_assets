import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { get_invoices, create_invoice, update_invoice, get_patients } from '../api-client'
import { INVOICE_STATUS_OPTIONS } from '../types'
import type { InvoiceResponse, InvoiceListParams, CreateInvoiceInput, UpdateInvoiceInput, InvoiceStatus, PatientResponse } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<InvoiceResponse[]>([])
  const [patients, setPatients] = useState<PatientResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<InvoiceListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingInvoice, setEditingInvoice] = useState<InvoiceResponse | null>(null)
  const [createForm, setCreateForm] = useState<CreateInvoiceInput>({
    patient_id: '',
    service_date: '',
    amount: 0,
    description: '',
    procedure_codes: [],
    diagnosis_codes: [],
    notes: ''
  })
  const [editForm, setEditForm] = useState<UpdateInvoiceInput | null>(null)
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null)
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  useEffect(() => {
    const statusParam = searchParams.get('status')
    if (statusParam) {
      const statuses = statusParam.split(',')
      if (statuses.length === 1) {
        setFilters(prev => ({ ...prev, status: statuses[0] as InvoiceStatus }))
      }
    }
    loadInvoices()
    loadPatients()
  }, [])

  useEffect(() => {
    loadInvoices()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadInvoices = async () => {
    setLoading(true)
    try {
      const data = await get_invoices(filters)
      setInvoices(data.data)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadPatients = async () => {
    try {
      const data = await get_patients({ page_size: 100 })
      setPatients(data.data)
    } catch (e) {
      console.error('Failed to load patients:', e)
    }
  }

  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce)
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, patient_id: value || undefined }))
    }, 300)
    setSearchDebounce(timer)
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newInvoice = await create_invoice({
        ...createForm,
        procedure_codes: createForm.procedure_codes.length ? createForm.procedure_codes : undefined,
        diagnosis_codes: createForm.diagnosis_codes.length ? createForm.diagnosis_codes : undefined
      })
      setInvoices(prev => [newInvoice, ...prev])
      setShowCreateModal(false)
      setCreateForm({
        patient_id: '',
        service_date: '',
        amount: 0,
        description: '',
        procedure_codes: [],
        diagnosis_codes: [],
        notes: ''
      })
      setToast('Invoice created successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingInvoice || !editForm) return
    try {
      const updatedInvoice = await update_invoice(editingInvoice.id, {
        ...editForm,
        procedure_codes: editForm.procedure_codes.length ? editForm.procedure_codes : undefined,
        diagnosis_codes: editForm.diagnosis_codes.length ? editForm.diagnosis_codes : undefined
      })
      setInvoices(prev => prev.map(i => i.id === editingInvoice.id ? updatedInvoice : i))
      setEditingInvoice(null)
      setEditForm(null)
      setToast('Invoice updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const formatCurrency = (amount: number) => 
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount)

  const columns: Column<InvoiceResponse>[] = [
    {
      key: 'invoice_number',
      header: 'Invoice #',
      render: (value) => <span className="monospace">{value}</span>
    },
    { key: 'patient_name', header: 'Patient' },
    {
      key: 'service_date',
      header: 'Service Date',
      render: (value) => new Date(value as string).toLocaleDateString()
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (value) => <span className="currency">{formatCurrency(value as number)}</span>
    },
    {
      key: 'balance',
      header: 'Balance',
      render: (value) => <span className="currency">{formatCurrency(value as number)}</span>
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`pill ${value}`}>{value}</span>
    },
    {
      key: 'due_date',
      header: 'Due Date',
      render: (value) => new Date(value as string).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            className="btn btn-sm"
            onClick={() => {
              setEditingInvoice(row)
              setEditForm({
                patient_id: row.patient_id,
                service_date: row.service_date,
                amount: row.amount,
                description: row.description,
                procedure_codes: row.procedure_codes,
                diagnosis_codes: row.diagnosis_codes,
                notes: row.notes || ''
              })
            }}
          >
            Edit
          </button>
          <button
            className="btn btn-sm btn-primary"
            onClick={() => navigate(`/invoices/${row.id}`)}
          >
            View Details
          </button>
        </div>
      )
    }
  ]

  return (
    <>
      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Patient Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search by patient name..."
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as InvoiceStatus || undefined }))}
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
            onChange={(e) => setFilters(prev => ({ ...prev, date_from: e.target.value || undefined }))}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Date To</label>
          <input
            type="date"
            className="input"
            value={filters.date_to || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, date_to: e.target.value || undefined }))}
          />
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Invoice
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Invoices</h3>
        </div>
        <div className="card-content" style={{ padding: 0 }}>
          {loading ? (
            <div className="loading">Loading invoices...</div>
          ) : (
            <DataTable 
              data={invoices} 
              columns={columns} 
              rowClassName={(row) => row.is_overdue ? 'overdue' : ''}
            />
          )}
        </div>
      </div>

      {showCreateModal && (
        <div className="modal" onClick={(e) => e.target === e.currentTarget && setShowCreateModal(false)}>
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Add New Invoice</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <form className="form" onSubmit={handleCreateSubmit}>
                <div className="form-group">
                  <label className="form-label required">Patient</label>
                  <select
                    className="select"
                    required
                    value={createForm.patient_id}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, patient_id: e.target.value }))}
                  >
                    <option value="">Select Patient</option>
                    {patients.map(patient => (
                      <option key={patient.id} value={patient.id}>
                        {patient.first_name} {patient.last_name} ({patient.patient_number})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Service Date</label>
                  <input
                    type="date"
                    className="input"
                    required
                    value={createForm.service_date}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, service_date: e.target.value }))}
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
                    value={createForm.amount}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, amount: Number(e.target.value) }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Description</label>
                  <textarea
                    className="textarea"
                    required
                    value={createForm.description}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Procedure Codes (JSON)</label>
                  <textarea
                    className="textarea"
                    placeholder='["99213", "99214"]'
                    value={JSON.stringify(createForm.procedure_codes)}
                    onChange={(e) => {
                      try {
                        const codes = JSON.parse(e.target.value || '[]')
                        setCreateForm(prev => ({ ...prev, procedure_codes: codes }))
                      } catch {
                        setCreateForm(prev => ({ ...prev, procedure_codes: [] }))
                      }
                    }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Diagnosis Codes (JSON)</label>
                  <textarea
                    className="textarea"
                    placeholder='["Z00.00", "Z51.11"]'
                    value={JSON.stringify(createForm.diagnosis_codes)}
                    onChange={(e) => {
                      try {
                        const codes = JSON.parse(e.target.value || '[]')
                        setCreateForm(prev => ({ ...prev, diagnosis_codes: codes }))
                      } catch {
                        setCreateForm(prev => ({ ...prev, diagnosis_codes: [] }))
                      }
                    }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="textarea"
                    value={createForm.notes}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, notes: e.target.value }))}
                  />
                </div>
                <div className="form-actions">
                  <button type="button" className="btn" onClick={() => setShowCreateModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary">Create Invoice</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {editingInvoice && editForm && (
        <div className="modal" onClick={(e) => e.target === e.currentTarget && setEditingInvoice(null)}>
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit Invoice</h3>
              <button className="modal-close" onClick={() => setEditingInvoice(null)}>×</button>
            </div>
            <div className="modal-body">
              <form className="form" onSubmit={handleEditSubmit}>
                <div className="form-group">
                  <label className="form-label required">Patient</label>
                  <select
                    className="select"
                    required
                    value={editForm.patient_id}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, patient_id: e.target.value } : null)}
                  >
                    <option value="">Select Patient</option>
                    {patients.map(patient => (
                      <option key={patient.id} value={patient.id}>
                        {patient.first_name} {patient.last_name} ({patient.patient_number})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Service Date</label>
                  <input
                    type="date"
                    className="input"
                    required
                    value={editForm.service_date}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, service_date: e.target.value } : null)}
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
                    value={editForm.amount}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, amount: Number(e.target.value) } : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Description</label>
                  <textarea
                    className="textarea"
                    required
                    value={editForm.description}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, description: e.target.value } : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Procedure Codes (JSON)</label>
                  <textarea
                    className="textarea"
                    placeholder='["99213", "99214"]'
                    value={JSON.stringify(editForm.procedure_codes)}
                    onChange={(e) => {
                      try {
                        const codes = JSON.parse(e.target.value || '[]')
                        setEditForm(prev => prev ? { ...prev, procedure_codes: codes } : null)
                      } catch {
                        setEditForm(prev => prev ? { ...prev, procedure_codes: [] } : null)
                      }
                    }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Diagnosis Codes (JSON)</label>
                  <textarea
                    className="textarea"
                    placeholder='["Z00.00", "Z51.11"]'
                    value={JSON.stringify(editForm.diagnosis_codes)}
                    onChange={(e) => {
                      try {
                        const codes = JSON.parse(e.target.value || '[]')
                        setEditForm(prev => prev ? { ...prev, diagnosis_codes: codes } : null)
                      } catch {
                        setEditForm(prev => prev ? { ...prev, diagnosis_codes: [] } : null)
                      }
                    }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="textarea"
                    value={editForm.notes || ''}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, notes: e.target.value } : null)}
                  />
                </div>
                <div className="form-actions">
                  <button type="button" className="btn" onClick={() => setEditingInvoice(null)}>Cancel</button>
                  <button type="submit" className="btn btn-primary">Update Invoice</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { get_claims, create_claim, update_claim, submit_claim, get_patients, get_invoices } from '../api-client'
import { CLAIM_STATUS_OPTIONS } from '../types'
import type { ClaimResponse, ClaimListParams, CreateClaimInput, UpdateClaimInput, ClaimStatus, PatientResponse, InvoiceResponse } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function ClaimsPage() {
  const [claims, setClaims] = useState<ClaimResponse[]>([])
  const [patients, setPatients] = useState<PatientResponse[]>([])
  const [invoices, setInvoices] = useState<InvoiceResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<ClaimListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingClaim, setEditingClaim] = useState<ClaimResponse | null>(null)
  const [submittingId, setSubmittingId] = useState<string | null>(null)
  const [createForm, setCreateForm] = useState<CreateClaimInput>({
    patient_id: '',
    invoice_id: '',
    payer_name: '',
    claim_amount: 0,
    procedure_codes: [],
    diagnosis_codes: [],
    notes: ''
  })
  const [editForm, setEditForm] = useState<UpdateClaimInput | null>(null)
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null)
  const [payerDebounce, setPayerDebounce] = useState<ReturnType<typeof setTimeout> | null>(null)
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  useEffect(() => {
    const statusParam = searchParams.get('status')
    if (statusParam) {
      setFilters(prev => ({ ...prev, status: statusParam as ClaimStatus }))
    }
    loadClaims()
    loadPatients()
    loadInvoices()
  }, [])

  useEffect(() => {
    loadClaims()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadClaims = async () => {
    setLoading(true)
    try {
      const data = await get_claims(filters)
      setClaims(data.data)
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

  const loadInvoices = async () => {
    try {
      const data = await get_invoices({ page_size: 100 })
      setInvoices(data.data)
    } catch (e) {
      console.error('Failed to load invoices:', e)
    }
  }

  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce)
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, patient_id: value || undefined }))
    }, 300)
    setSearchDebounce(timer)
  }

  const handlePayerChange = (value: string) => {
    if (payerDebounce) clearTimeout(payerDebounce)
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, payer_name: value || undefined }))
    }, 300)
    setPayerDebounce(timer)
  }

  const handleSubmitClaim = async (id: string) => {
    if (!window.confirm('Are you sure you want to submit this claim?')) return
    setSubmittingId(id)
    try {
      const updatedClaim = await submit_claim(id)
      setClaims(prev => prev.map(c => c.id === id ? updatedClaim : c))
      setToast('Claim submitted successfully')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setSubmittingId(null)
    }
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newClaim = await create_claim({
        ...createForm,
        procedure_codes: createForm.procedure_codes.length ? createForm.procedure_codes : undefined,
        diagnosis_codes: createForm.diagnosis_codes.length ? createForm.diagnosis_codes : undefined
      })
      setClaims(prev => [newClaim, ...prev])
      setShowCreateModal(false)
      setCreateForm({
        patient_id: '',
        invoice_id: '',
        payer_name: '',
        claim_amount: 0,
        procedure_codes: [],
        diagnosis_codes: [],
        notes: ''
      })
      setToast('Claim created successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingClaim || !editForm) return
    try {
      const updatedClaim = await update_claim(editingClaim.id, {
        ...editForm,
        procedure_codes: editForm.procedure_codes.length ? editForm.procedure_codes : undefined,
        diagnosis_codes: editForm.diagnosis_codes.length ? editForm.diagnosis_codes : undefined
      })
      setClaims(prev => prev.map(c => c.id === editingClaim.id ? updatedClaim : c))
      setEditingClaim(null)
      setEditForm(null)
      setToast('Claim updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const formatCurrency = (amount: number) => 
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount)

  const columns: Column<ClaimResponse>[] = [
    {
      key: 'claim_number',
      header: 'Claim #',
      render: (value) => <span className="monospace">{value}</span>
    },
    { key: 'patient_name', header: 'Patient' },
    { key: 'payer_name', header: 'Payer' },
    {
      key: 'claim_amount',
      header: 'Amount',
      render: (value) => <span className="currency">{formatCurrency(value as number)}</span>
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`pill ${value}`}>{value}</span>
    },
    {
      key: 'submitted_at',
      header: 'Submitted',
      render: (value) => value ? new Date(value as string).toLocaleDateString() : '-'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            className="btn btn-sm"
            onClick={() => {
              setEditingClaim(row)
              setEditForm({
                patient_id: row.patient_id,
                invoice_id: row.invoice_id,
                payer_name: row.payer_name,
                claim_amount: row.claim_amount,
                procedure_codes: row.procedure_codes,
                diagnosis_codes: row.diagnosis_codes,
                notes: row.notes || ''
              })
            }}
          >
            Edit
          </button>
          {row.status === 'pending' && (
            <button
              className="btn btn-sm btn-primary"
              onClick={() => handleSubmitClaim(row.id)}
              disabled={submittingId === row.id}
            >
              {submittingId === row.id ? 'Submitting...' : 'Submit'}
            </button>
          )}
          <button
            className="btn btn-sm btn-primary"
            onClick={() => navigate(`/claims/${row.id}`)}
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
            onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as ClaimStatus || undefined }))}
          >
            <option value="">All</option>
            {CLAIM_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Payer</label>
          <input
            type="text"
            className="input"
            placeholder="Search by payer..."
            onChange={(e) => handlePayerChange(e.target.value)}
          />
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
          + Add Claim
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Insurance Claims</h3>
        </div>
        <div className="card-content" style={{ padding: 0 }}>
          {loading ? (
            <div className="loading">Loading claims...</div>
          ) : (
            <DataTable data={claims} columns={columns} />
          )}
        </div>
      </div>

      {showCreateModal && (
        <div className="modal" onClick={(e) => e.target === e.currentTarget && setShowCreateModal(false)}>
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Add New Claim</h3>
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
                  <label className="form-label required">Invoice</label>
                  <select
                    className="select"
                    required
                    value={createForm.invoice_id}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, invoice_id: e.target.value }))}
                  >
                    <option value="">Select Invoice</option>
                    {invoices.map(invoice => (
                      <option key={invoice.id} value={invoice.id}>
                        {invoice.invoice_number} - {invoice.patient_name} (${invoice.amount})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Payer Name</label>
                  <input
                    type="text"
                    className="input"
                    required
                    value={createForm.payer_name}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, payer_name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Claim Amount</label>
                  <input
                    type="number"
                    className="input"
                    required
                    min="0"
                    step="0.01"
                    value={createForm.claim_amount}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, claim_amount: Number(e.target.value) }))}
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
                  <button type="submit" className="btn btn-primary">Create Claim</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {editingClaim && editForm && (
        <div className="modal" onClick={(e) => e.target === e.currentTarget && setEditingClaim(null)}>
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit Claim</h3>
              <button className="modal-close" onClick={() => setEditingClaim(null)}>×</button>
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
                  <label className="form-label required">Invoice</label>
                  <select
                    className="select"
                    required
                    value={editForm.invoice_id}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, invoice_id: e.target.value } : null)}
                  >
                    <option value="">Select Invoice</option>
                    {invoices.map(invoice => (
                      <option key={invoice.id} value={invoice.id}>
                        {invoice.invoice_number} - {invoice.patient_name} (${invoice.amount})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Payer Name</label>
                  <input
                    type="text"
                    className="input"
                    required
                    value={editForm.payer_name}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, payer_name: e.target.value } : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Claim Amount</label>
                  <input
                    type="number"
                    className="input"
                    required
                    min="0"
                    step="0.01"
                    value={editForm.claim_amount}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, claim_amount: Number(e.target.value) } : null)}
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
                  <button type="button" className="btn" onClick={() => setEditingClaim(null)}>Cancel</button>
                  <button type="submit" className="btn btn-primary">Update Claim</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
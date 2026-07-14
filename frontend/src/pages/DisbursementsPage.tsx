import { useState, useEffect } from 'react'
import { get_disbursements, create_disbursement, update_disbursement } from '../api-client'
import DataTable from '../components/DataTable'
import type { DisbursementResponse, DisbursementRequest, DisbursementListParams } from '../types'
import { DISBURSEMENT_STATUS_OPTIONS } from '../types'

export default function DisbursementsPage() {
  const [disbursements, setDisbursements] = useState<DisbursementResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showUpdateModal, setShowUpdateModal] = useState(false)
  const [updatingDisbursement, setUpdatingDisbursement] = useState<DisbursementResponse | null>(null)
  const [filters, setFilters] = useState<DisbursementListParams>({})
  const [processing, setProcessing] = useState<string | null>(null)
  
  const [createForm, setCreateForm] = useState<DisbursementRequest>({
    application_id: '',
    amount: 0,
    account_number: '',
    ifsc_code: '',
    account_holder_name: ''
  })
  
  const [updateForm, setUpdateForm] = useState({
    status: 'completed' as string,
    transaction_id: '',
    failure_reason: '',
    notes: ''
  })

  useEffect(() => {
    loadDisbursements()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadDisbursements = async () => {
    try {
      setLoading(true)
      const data = await get_disbursements(filters)
      setDisbursements(data.disbursements)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newDisbursement = await create_disbursement(createForm)
      setDisbursements([newDisbursement, ...disbursements])
      setShowCreateModal(false)
      setCreateForm({
        application_id: '',
        amount: 0,
        account_number: '',
        ifsc_code: '',
        account_holder_name: ''
      })
      setToast('Disbursement created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!updatingDisbursement) return
    
    try {
      const updatedDisbursement = await update_disbursement(updatingDisbursement.id, updateForm)
      setDisbursements(disbursements.map(d => d.id === updatedDisbursement.id ? updatedDisbursement : d))
      setShowUpdateModal(false)
      setUpdatingDisbursement(null)
      setToast('Disbursement updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleMarkCompleted = async (id: string) => {
    setProcessing(id)
    try {
      const updatedDisbursement = await update_disbursement(id, { status: 'completed' })
      setDisbursements(disbursements.map(d => d.id === updatedDisbursement.id ? updatedDisbursement : d))
      setToast('Disbursement marked as completed')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setProcessing(null)
    }
  }

  const handleMarkFailed = async (id: string) => {
    setProcessing(id)
    try {
      const updatedDisbursement = await update_disbursement(id, { status: 'failed', failure_reason: 'Processing failed' })
      setDisbursements(disbursements.map(d => d.id === updatedDisbursement.id ? updatedDisbursement : d))
      setToast('Disbursement marked as failed')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setProcessing(null)
    }
  }

  const openUpdateModal = (disbursement: DisbursementResponse) => {
    setUpdatingDisbursement(disbursement)
    setUpdateForm({
      status: disbursement.status,
      transaction_id: disbursement.transaction_id || '',
      failure_reason: disbursement.failure_reason || '',
      notes: disbursement.notes || ''
    })
    setShowUpdateModal(true)
  }

  const formatCurrency = (amount: number) => {
    return `₹${amount.toLocaleString('en-IN')}`
  }

  const formatDate = (dateString: string | null) => {
    return dateString ? new Date(dateString).toLocaleDateString('en-IN') : '-'
  }

  const columns = [
    { key: 'disbursement_number' as keyof DisbursementResponse, header: 'Disbursement #' },
    { key: 'application_number' as keyof DisbursementResponse, header: 'Application #' },
    { key: 'customer_name' as keyof DisbursementResponse, header: 'Customer' },
    { 
      key: 'amount' as keyof DisbursementResponse, 
      header: 'Amount',
      render: (value: any) => <span className="currency">{formatCurrency(value)}</span>
    },
    { 
      key: 'status' as keyof DisbursementResponse, 
      header: 'Status',
      render: (value: any) => <span className={`status-badge status-${value}`}>{value}</span>
    },
    { key: 'bank_name' as keyof DisbursementResponse, header: 'Bank' },
    { 
      key: 'processed_at' as keyof DisbursementResponse, 
      header: 'Processed At',
      render: (value: any) => formatDate(value)
    },
    {
      key: 'id' as keyof DisbursementResponse,
      header: 'Actions',
      render: (_value: any, row: DisbursementResponse) => (
        <div className="actions">
          <button className="btn btn-outline" onClick={() => openUpdateModal(row)}>
            Update
          </button>
          {row.status === 'processing' && (
            <>
              <button 
                className="btn btn-success" 
                onClick={() => handleMarkCompleted(row.id)}
                disabled={processing === row.id}
              >
                {processing === row.id ? 'Processing...' : 'Complete'}
              </button>
              <button 
                className="btn btn-danger" 
                onClick={() => handleMarkFailed(row.id)}
                disabled={processing === row.id}
              >
                {processing === row.id ? 'Processing...' : 'Mark Failed'}
              </button>
            </>
          )}
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Disbursements</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + New Disbursement
        </button>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Status</label>
          <select 
            className="form-control"
            value={filters.status?.[0] || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value ? [e.target.value] : undefined })}
          >
            <option value="">All Statuses</option>
            {DISBURSEMENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Application ID</label>
          <input
            type="text"
            className="form-control"
            value={filters.application_id || ''}
            onChange={(e) => setFilters({ ...filters, application_id: e.target.value || undefined })}
            placeholder="Search by application ID"
          />
        </div>
      </div>

      <DataTable 
        data={disbursements}
        columns={columns}
        loading={loading}
        emptyMessage="No disbursements found."
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Disbursement</h2>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Application ID *</label>
                    <input
                      type="text"
                      className="form-control"
                      value={createForm.application_id}
                      onChange={(e) => setCreateForm({ ...createForm, application_id: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Amount *</label>
                    <input
                      type="number"
                      className="form-control"
                      value={createForm.amount}
                      onChange={(e) => setCreateForm({ ...createForm, amount: Number(e.target.value) })}
                      min="1"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Account Number *</label>
                    <input
                      type="text"
                      className="form-control"
                      value={createForm.account_number}
                      onChange={(e) => setCreateForm({ ...createForm, account_number: e.target.value })}
                      maxLength={20}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">IFSC Code *</label>
                    <input
                      type="text"
                      className="form-control"
                      value={createForm.ifsc_code}
                      onChange={(e) => setCreateForm({ ...createForm, ifsc_code: e.target.value.toUpperCase() })}
                      pattern="[A-Z]{4}0[A-Z0-9]{6}"
                      maxLength={11}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Account Holder Name *</label>
                    <input
                      type="text"
                      className="form-control"
                      value={createForm.account_holder_name}
                      onChange={(e) => setCreateForm({ ...createForm, account_holder_name: e.target.value })}
                      maxLength={100}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Bank Name</label>
                    <input
                      type="text"
                      className="form-control"
                      value={createForm.bank_name || ''}
                      onChange={(e) => setCreateForm({ ...createForm, bank_name: e.target.value })}
                      maxLength={100}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Disbursement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showUpdateModal && (
        <div className="modal-overlay" onClick={() => setShowUpdateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Update Disbursement Status</h2>
            </div>
            <form onSubmit={handleUpdateSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Status *</label>
                    <select
                      className="form-control"
                      value={updateForm.status}
                      onChange={(e) => setUpdateForm({ ...updateForm, status: e.target.value })}
                      required
                    >
                      {DISBURSEMENT_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Transaction ID</label>
                    <input
                      type="text"
                      className="form-control"
                      value={updateForm.transaction_id}
                      onChange={(e) => setUpdateForm({ ...updateForm, transaction_id: e.target.value })}
                      maxLength={100}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Failure Reason</label>
                    <input
                      type="text"
                      className="form-control"
                      value={updateForm.failure_reason}
                      onChange={(e) => setUpdateForm({ ...updateForm, failure_reason: e.target.value })}
                      maxLength={500}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Notes</label>
                    <textarea
                      className="form-control"
                      value={updateForm.notes}
                      onChange={(e) => setUpdateForm({ ...updateForm, notes: e.target.value })}
                      rows={3}
                      maxLength={500}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowUpdateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Status
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${error ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}
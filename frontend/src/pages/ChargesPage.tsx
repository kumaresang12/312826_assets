import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { get_charges, create_charge } from '../api-client'
import type { Charge, ChargeListParams, ChargeCreateRequest } from '../types'
import { CHARGE_TYPE_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function ChargesPage() {
  const { accountId } = useParams<{ accountId: string }>()
  const [charges, setCharges] = useState<Charge[]>([])
  const [loading, setLoading] = useState(false)
  const [filters, setFilters] = useState<ChargeListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [createForm, setCreateForm] = useState<ChargeCreateRequest>({
    charge_type: 'room',
    amount: 0,
    description: '',
    applied_date: new Date().toISOString().split('T')[0],
  })
  const [toast, setToast] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  const loadCharges = async (params: ChargeListParams = {}) => {
    if (!accountId) return
    setLoading(true)
    try {
      const response = await get_charges(accountId, params)
      setCharges(response.items)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCharges(filters)
  }, [filters, accountId])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!accountId) return
    setActionLoading('create')
    try {
      const newCharge = await create_charge(accountId, createForm)
      setCharges([...charges, newCharge])
      setShowCreateModal(false)
      setCreateForm({
        charge_type: 'room',
        amount: 0,
        description: '',
        applied_date: new Date().toISOString().split('T')[0],
      })
      setToast('Charge created successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setActionLoading(null)
    }
  }

  const columns: Column<Charge>[] = [
    { 
      key: 'applied_date', 
      header: 'Applied Date',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'charge_type',
      header: 'Type',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    },
    { key: 'description', header: 'Description' },
    { 
      key: 'amount', 
      header: 'Amount',
      render: (value) => <span className="currency">${Number(value).toFixed(2)}</span>
    },
    { key: 'reference', header: 'Reference' }
  ]

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Charges</h1>
        <div className="page-actions">
          <button 
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + Add Charge
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Charge Type</label>
          <select
            className="select"
            value={filters.charge_type || ''}
            onChange={(e) => setFilters({ ...filters, charge_type: e.target.value as any || undefined })}
          >
            <option value="">All</option>
            {CHARGE_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
      </div>

      <DataTable
        data={charges}
        columns={columns}
        loading={loading}
        emptyMessage="No charges found"
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Charge</h2>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Charge Type *</label>
                  <select
                    className="form-input"
                    value={createForm.charge_type}
                    onChange={(e) => setCreateForm({ ...createForm, charge_type: e.target.value as any })}
                    required
                  >
                    {CHARGE_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Amount *</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-input"
                    value={createForm.amount}
                    onChange={(e) => setCreateForm({ ...createForm, amount: Number(e.target.value) })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.description}
                    onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Applied Date *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={createForm.applied_date}
                    onChange={(e) => setCreateForm({ ...createForm, applied_date: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Reference</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.reference || ''}
                    onChange={(e) => setCreateForm({ ...createForm, reference: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={actionLoading === 'create'}
                >
                  {actionLoading === 'create' ? 'Creating...' : 'Create'}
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
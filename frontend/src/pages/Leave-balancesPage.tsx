import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { 
  get_leave_balances, 
  update_leave_balance,
  get_leave_types
} from '../api-client'
import type { 
  LeaveBalanceResponse, 
  LeaveBalanceUpdate,
  LeaveBalanceListParams,
  LeaveTypeResponse,
  WorkdaySyncStatus
} from '../types'

export default function LeaveBalancesPage() {
  const [balances, setBalances] = useState<LeaveBalanceResponse[]>([])
  const [leaveTypes, setLeaveTypes] = useState<LeaveTypeResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [editingBalance, setEditingBalance] = useState<LeaveBalanceResponse | null>(null)
  const [form, setForm] = useState<LeaveBalanceUpdate>({
    manual_adjustment: 0,
    adjustment_reason: ''
  })
  const [filters, setFilters] = useState<LeaveBalanceListParams>({})
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const loadData = async (filterParams: LeaveBalanceListParams = {}) => {
    try {
      setLoading(true)
      setError(null)
      const response = await get_leave_balances(filterParams)
      setBalances(response.items)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadLeaveTypes = async () => {
    try {
      const types = await get_leave_types({ active_only: true })
      setLeaveTypes(types)
    } catch (err) {
      console.error('Failed to load leave types:', err)
    }
  }

  useEffect(() => {
    loadData(filters)
  }, [filters])

  useEffect(() => {
    loadLeaveTypes()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingBalance) return

    setSubmitting(true)
    try {
      const updated = await update_leave_balance(editingBalance.id, form)
      setBalances(prev => prev.map(b => b.id === updated.id ? updated : b))
      setToast('Leave balance updated successfully')
      setShowModal(false)
      setEditingBalance(null)
      setForm({ manual_adjustment: 0, adjustment_reason: '' })
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = (balance: LeaveBalanceResponse) => {
    setEditingBalance(balance)
    setForm({
      manual_adjustment: balance.manual_adjustment || 0,
      adjustment_reason: ''
    })
    setShowModal(true)
  }

  const getSyncStatusPill = (status?: WorkdaySyncStatus) => {
    if (!status) return <span className="status-pill">N/A</span>
    const className = `status-pill sync-${status}`
    return <span className={className}>{status.toUpperCase()}</span>
  }

  const formatDate = (dateString: string | null) => {
    return dateString ? new Date(dateString).toLocaleDateString() : 'Never'
  }

  const columns: Column<LeaveBalanceResponse>[] = [
    {
      key: 'employee_name',
      header: 'Employee',
      render: (value) => value || 'N/A'
    },
    {
      key: 'leave_type_name', 
      header: 'Leave Type',
      render: (value) => value || 'N/A'
    },
    {
      key: 'accrued_balance',
      header: 'Accrued',
      render: (value) => `${value} days`
    },
    {
      key: 'used_balance',
      header: 'Used',
      render: (value) => `${value} days`
    },
    {
      key: 'pending_balance',
      header: 'Pending',
      render: (value) => `${value} days`
    },
    {
      key: 'available_balance',
      header: 'Available', 
      render: (value) => `${value} days`
    },
    {
      key: 'workday_sync_status',
      header: 'Sync Status',
      render: (value) => getSyncStatusPill(value as WorkdaySyncStatus)
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button 
            className="btn btn-sm btn-secondary" 
            onClick={() => handleEdit(row)}
          >
            Adjust
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Leave Balances</h1>
        <p className="page-subtitle">View and manage employee leave balances</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">All Balances</h2>
        </div>
        
        <div className="card-content">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Employee ID</label>
              <input 
                type="text"
                className="input"
                placeholder="Enter employee ID"
                value={filters.employee_id || ''}
                onChange={(e) => setFilters(prev => ({...prev, employee_id: e.target.value || undefined}))}
              />
            </div>
            
            <div className="filter-group">
              <label className="filter-label">Leave Type</label>
              <select 
                className="select"
                value={filters.leave_type || ''}
                onChange={(e) => setFilters(prev => ({...prev, leave_type: e.target.value || undefined}))}
              >
                <option value="">All</option>
                {leaveTypes.map(type => (
                  <option key={type.id} value={type.name}>
                    {type.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <DataTable
            data={balances}
            columns={columns}
            loading={loading}
            error={error}
            emptyMessage="No leave balances found."
          />
        </div>
      </div>

      {showModal && editingBalance && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Adjust Leave Balance</h3>
              <button 
                className="modal-close" 
                onClick={() => {
                  setShowModal(false)
                  setEditingBalance(null)
                }}
              >
                ×
              </button>
            </div>
            
            <form onSubmit={handleSubmit}>
              <div className="modal-content">
                <div style={{ marginBottom: '1rem', padding: '1rem', backgroundColor: 'var(--gray-50)', borderRadius: 'var(--border-radius)' }}>
                  <strong>{editingBalance.employee_name} - {editingBalance.leave_type_name}</strong>
                  <div style={{ fontSize: '0.875rem', color: 'var(--gray-600)', marginTop: '0.25rem' }}>
                    Current Available: {editingBalance.available_balance} days
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Manual Adjustment (days)</label>
                  <input
                    type="number"
                    step="0.5"
                    className="input form-input"
                    value={form.manual_adjustment}
                    onChange={(e) => setForm(prev => ({...prev, manual_adjustment: Number(e.target.value)}))}
                    placeholder="Enter adjustment amount (+ or -)"
                  />
                  <small style={{ color: 'var(--gray-600)', fontSize: '0.75rem' }}>
                    Positive values add to balance, negative values subtract
                  </small>
                </div>

                <div className="form-group">
                  <label className="form-label">Adjustment Reason</label>
                  <textarea
                    className="textarea form-input"
                    value={form.adjustment_reason}
                    onChange={(e) => setForm(prev => ({...prev, adjustment_reason: e.target.value}))}
                    placeholder="Reason for this adjustment"
                    maxLength={500}
                    required={!!form.manual_adjustment}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowModal(false)
                    setEditingBalance(null)
                  }}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Updating...' : 'Update Balance'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}
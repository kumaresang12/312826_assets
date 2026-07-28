import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { get_leave_balances, update_leave_balance, get_leave_types } from '../api-client'
import DataTable from '../components/DataTable'
import type { LeaveBalanceResponse, LeaveBalanceListParams, LeaveBalanceUpdate, LeaveTypeResponse } from '../types'

export default function LeaveBalancesPage() {
  const { id } = useParams<{ id: string }>()
  const [balances, setBalances] = useState<LeaveBalanceResponse[]>([])
  const [leaveTypes, setLeaveTypes] = useState<LeaveTypeResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<LeaveBalanceListParams>({})
  const [selectedLeaveTypes, setSelectedLeaveTypes] = useState<string[]>([])
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingBalance, setEditingBalance] = useState<LeaveBalanceResponse | null>(null)
  const [updateForm, setUpdateForm] = useState<LeaveBalanceUpdate>({})
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    loadLeaveTypes()
    loadBalances()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadBalances = async () => {
    try {
      setLoading(true)
      const filterParams = { ...filters }
      if (selectedLeaveTypes.length > 0) {
        filterParams.leave_type = selectedLeaveTypes.join(',')
      }
      const data = await get_leave_balances(filterParams)
      setBalances(data.balances)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadLeaveTypes = async () => {
    try {
      const data = await get_leave_types()
      setLeaveTypes(data.leave_types)
    } catch (err) {
      console.error('Failed to load leave types:', err)
    }
  }

  const handleLeaveTypeToggle = (leaveType: string) => {
    setSelectedLeaveTypes(prev => 
      prev.includes(leaveType) 
        ? prev.filter(t => t !== leaveType)
        : [...prev, leaveType]
    )
  }

  const openEditModal = (balance: LeaveBalanceResponse) => {
    setEditingBalance(balance)
    setUpdateForm({
      annual_allocation: balance.annual_allocation,
      carryover_days: balance.carryover_days,
      adjustment_reason: ''
    })
    setShowEditModal(true)
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingBalance) return
    
    try {
      const updatedBalance = await update_leave_balance(editingBalance.id, updateForm)
      setBalances(prev => prev.map(b => b.id === updatedBalance.id ? updatedBalance : b))
      setShowEditModal(false)
      setEditingBalance(null)
      setUpdateForm({})
      setToast('Leave balance updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleExport = async () => {
    try {
      const filterParams = { ...filters }
      if (selectedLeaveTypes.length > 0) {
        filterParams.leave_type = selectedLeaveTypes.join(',')
      }
      const data = await get_leave_balances(filterParams)
      
      const csvContent = [
        ['Employee', 'Leave Type', 'Annual Allocation', 'Used Days', 'Pending Days', 'Available Days', 'Carryover Days', 'Fiscal Year'].join(','),
        ...data.balances.map(balance => [
          balance.employee_name,
          balance.leave_type,
          balance.annual_allocation,
          balance.used_days,
          balance.pending_days,
          balance.available_days,
          balance.carryover_days,
          balance.fiscal_year
        ].join(','))
      ].join('\n')

      const blob = new Blob([csvContent], { type: 'text/csv' })
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'leave-balances.csv'
      a.click()
      window.URL.revokeObjectURL(url)
      setToast('Leave balances exported successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const getUsagePercentage = (used: number, total: number) => {
    if (total === 0) return 0
    return Math.min((used / total) * 100, 100)
  }

  const getUsageColor = (percentage: number) => {
    if (percentage < 50) return 'var(--success)'
    if (percentage < 80) return 'var(--warning)'
    return 'var(--error)'
  }

  const columns = [
    {
      key: 'leave_type' as keyof LeaveBalanceResponse,
      header: 'Leave Type'
    },
    {
      key: 'annual_allocation' as keyof LeaveBalanceResponse,
      header: 'Annual Allocation'
    },
    {
      key: 'used_days' as keyof LeaveBalanceResponse,
      header: 'Used Days'
    },
    {
      key: 'pending_days' as keyof LeaveBalanceResponse,
      header: 'Pending Days'
    },
    {
      key: 'available_days' as keyof LeaveBalanceResponse,
      header: 'Available Days',
      render: (value: LeaveBalanceResponse[keyof LeaveBalanceResponse], row: LeaveBalanceResponse) => {
        const percentage = getUsagePercentage(row.used_days, row.annual_allocation)
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span>{String(value)}</span>
            <div style={{ 
              width: '60px', 
              height: '8px', 
              background: 'var(--bg-accent)', 
              borderRadius: '4px',
              overflow: 'hidden'
            }}>
              <div style={{ 
                width: `${percentage}%`, 
                height: '100%', 
                background: getUsageColor(percentage),
                transition: 'width 0.3s'
              }} />
            </div>
          </div>
        )
      }
    },
    {
      key: 'fiscal_year' as keyof LeaveBalanceResponse,
      header: 'Fiscal Year'
    },
    {
      key: 'id' as keyof LeaveBalanceResponse,
      header: 'Actions',
      render: (_: LeaveBalanceResponse[keyof LeaveBalanceResponse], row: LeaveBalanceResponse) => (
        <button
          className="btn btn-primary btn-sm"
          onClick={() => openEditModal(row)}
        >
          Edit
        </button>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Leave Balances</h1>
        <button className="btn btn-secondary" onClick={handleExport}>
          Export CSV
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Leave Types</label>
          <div className="checkbox-group">
            {leaveTypes.map(type => (
              <div key={type.id} className="checkbox-item">
                <input
                  type="checkbox"
                  id={`type-${type.id}`}
                  checked={selectedLeaveTypes.includes(type.name)}
                  onChange={() => handleLeaveTypeToggle(type.name)}
                />
                <label htmlFor={`type-${type.id}`}>
                  {type.name}
                  <span style={{ 
                    marginLeft: '0.5rem', 
                    padding: '0.125rem 0.25rem', 
                    fontSize: '0.75rem', 
                    borderRadius: 'var(--radius-sm)',
                    background: type.is_paid ? 'var(--success)' : 'var(--warning)',
                    color: 'white'
                  }}>
                    {type.is_paid ? 'Paid' : 'Unpaid'}
                  </span>
                </label>
              </div>
            ))}
          </div>
        </div>
        <div className="filter-group">
          <label className="filter-label">Fiscal Year</label>
          <select
            className="select"
            value={filters.leave_type || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, leave_type: e.target.value || undefined }))}
          >
            <option value="">All Years</option>
            <option value="2023">2023</option>
            <option value="2024">2024</option>
            <option value="2025">2025</option>
          </select>
        </div>
        <button className="btn btn-secondary" onClick={() => {
          setFilters({})
          setSelectedLeaveTypes([])
        }}>
          Clear Filters
        </button>
      </div>

      {error && (
        <div className="card">
          <div className="card-content">
            <p style={{ color: 'var(--error)' }}>Error: {error}</p>
          </div>
        </div>
      )}

      <DataTable
        data={balances}
        columns={columns}
        loading={loading}
        emptyMessage="No leave balances found"
      />

      {showEditModal && editingBalance && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Update Leave Balance</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div style={{ marginBottom: '1rem', padding: '1rem', background: 'var(--bg-accent)', borderRadius: 'var(--radius-sm)' }}>
                  <strong>{editingBalance.employee_name}</strong> - {editingBalance.leave_type}
                  <br />
                  Current: {editingBalance.used_days} used / {editingBalance.annual_allocation} allocated
                </div>
                <div className="form-group">
                  <label className="form-label">Annual Allocation <span className="form-required">*</span></label>
                  <input
                    type="number"
                    className="input"
                    min="0"
                    step="0.5"
                    value={updateForm.annual_allocation || ''}
                    onChange={(e) => setUpdateForm(prev => ({ ...prev, annual_allocation: Number(e.target.value) }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Carryover Days</label>
                  <input
                    type="number"
                    className="input"
                    min="0"
                    step="0.5"
                    value={updateForm.carryover_days || ''}
                    onChange={(e) => setUpdateForm(prev => ({ ...prev, carryover_days: Number(e.target.value) }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Adjustment Reason</label>
                  <textarea
                    className="textarea"
                    rows={3}
                    maxLength={500}
                    value={updateForm.adjustment_reason || ''}
                    onChange={(e) => setUpdateForm(prev => ({ ...prev, adjustment_reason: e.target.value }))}
                    placeholder="Reason for this balance adjustment..."
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Balance
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}
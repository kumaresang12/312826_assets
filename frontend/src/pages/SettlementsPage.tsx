import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_settlements, get_groups, create_settlement, approve_settlement } from '../api-client'
import type { SettlementResponse, SettlementListParams, GroupResponse, CreateSettlementRequest } from '../types'
import { STATUS_OPTIONS } from '../types'

function SettlementsPage() {
  const [settlements, setSettlements] = useState<SettlementResponse[]>([])
  const [groups, setGroups] = useState<GroupResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<SettlementListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [createForm, setCreateForm] = useState<CreateSettlementRequest>({
    payer_id: '',
    payee_id: '',
    amount: 0,
    group_id: '',
    description: ''
  })
  const [approving, setApproving] = useState<string | null>(null)

  useEffect(() => {
    loadData()
  }, [filters])

  useEffect(() => {
    loadGroups()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadData = async () => {
    try {
      setLoading(true)
      const data = await get_settlements(filters)
      setSettlements(data)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadGroups = async () => {
    try {
      const data = await get_groups()
      setGroups(data)
    } catch (err) {
      console.error('Failed to load groups:', err)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newSettlement = await create_settlement(createForm)
      setSettlements([newSettlement, ...settlements])
      setShowCreateModal(false)
      setCreateForm({
        payer_id: '',
        payee_id: '',
        amount: 0,
        group_id: '',
        description: ''
      })
      setToast('Settlement created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleApprove = async (id: string) => {
    try {
      setApproving(id)
      const updatedSettlement = await approve_settlement(id)
      setSettlements(settlements.map(settlement => 
        settlement.id === id ? updatedSettlement : settlement
      ))
      setToast('Settlement approved successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setApproving(null)
    }
  }

  const getStatusPill = (status: string) => {
    const className = `pill pill-${status}`
    return <span className={className}>{status}</span>
  }

  const columns: Column<SettlementResponse>[] = [
    {
      key: 'payer',
      header: 'Payer',
      render: (value: any) => `${value.first_name} ${value.last_name}`
    },
    {
      key: 'payee',
      header: 'Payee',
      render: (value: any) => `${value.first_name} ${value.last_name}`
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (value) => `$${Number(value).toFixed(2)}`
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => getStatusPill(String(value))
    },
    {
      key: 'group',
      header: 'Group',
      render: (value: any) => value.name
    },
    {
      key: 'created_at',
      header: 'Created Date',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (value, row) => (
        <div className="table-actions">
          {row.status === 'pending' && (
            <button 
              className="btn btn-sm btn-primary" 
              onClick={() => handleApprove(String(value))}
              disabled={approving === String(value)}
            >
              {approving === String(value) ? 'Approving...' : 'Approve'}
            </button>
          )}
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Settlements</h1>
        <p className="page-description">Track and approve expense settlements between group members</p>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Group</label>
          <select
            className="form-select"
            value={filters.group_id || ''}
            onChange={(e) => setFilters({...filters, group_id: e.target.value || undefined})}
          >
            <option value="">All Groups</option>
            {groups.map(group => (
              <option key={group.id} value={group.id}>{group.name}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters({...filters, status: e.target.value as any})}
          >
            <option value="">All Status</option>
            {STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + Create Settlement
          </button>
        </div>
      </div>

      <DataTable
        data={settlements}
        columns={columns}
        loading={loading}
        emptyMessage="No settlements found"
      />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Create Settlement</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Payer ID *</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="User ID of the payer"
                    value={createForm.payer_id}
                    onChange={(e) => setCreateForm({...createForm, payer_id: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Payee ID *</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="User ID of the payee"
                    value={createForm.payee_id}
                    onChange={(e) => setCreateForm({...createForm, payee_id: e.target.value})}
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
                    value={createForm.amount || ''}
                    onChange={(e) => setCreateForm({...createForm, amount: Number(e.target.value)})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Group *</label>
                  <select
                    className="form-select"
                    value={createForm.group_id}
                    onChange={(e) => setCreateForm({...createForm, group_id: e.target.value})}
                    required
                  >
                    <option value="">Select Group</option>
                    {groups.map(group => (
                      <option key={group.id} value={group.id}>{group.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={createForm.description || ''}
                    onChange={(e) => setCreateForm({...createForm, description: e.target.value || undefined})}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">Create Settlement</button>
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

export default SettlementsPage
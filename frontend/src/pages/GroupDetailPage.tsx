import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_group, update_group, get_expenses } from '../api-client'
import type { GroupResponse, UpdateGroupRequest, ExpenseResponse, ExpenseListParams } from '../types'
import { DEFAULT_SPLIT_TYPE_OPTIONS } from '../types'

function GroupDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [group, setGroup] = useState<GroupResponse | null>(null)
  const [groupExpenses, setGroupExpenses] = useState<ExpenseResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editForm, setEditForm] = useState<UpdateGroupRequest | null>(null)

  useEffect(() => {
    if (id) {
      loadGroup()
      loadGroupExpenses()
    }
  }, [id])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadGroup = async () => {
    if (!id) return
    try {
      setLoading(true)
      const data = await get_group(id)
      setGroup(data)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadGroupExpenses = async () => {
    if (!id) return
    try {
      const params: ExpenseListParams = { group_id: id, page_size: 10 }
      const data = await get_expenses(params)
      setGroupExpenses(data.data)
    } catch (err) {
      console.error('Failed to load group expenses:', err)
    }
  }

  const openEditModal = () => {
    if (!group) return
    setEditForm({
      name: group.name,
      description: group.description,
      default_split_type: group.default_split_type
    })
    setShowEditModal(true)
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!group || !editForm) return
    try {
      const updatedGroup = await update_group(group.id, editForm)
      setGroup(updatedGroup)
      setShowEditModal(false)
      setEditForm(null)
      setToast('Group updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  if (loading) return <div className="loading">Loading...</div>
  if (error) return <div className="error">{error}</div>
  if (!group) return <div className="error">Group not found</div>

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            ← Back
          </button>
          <div>
            <h1 className="page-title">Group Details</h1>
            <p className="page-description">{group.name}</p>
          </div>
        </div>
        <button className="btn btn-primary" onClick={openEditModal}>
          Edit Group
        </button>
      </div>

      <div className="detail-grid">
        <div className="detail-item">
          <div className="detail-label">Group Name</div>
          <div className="detail-value">{group.name}</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Description</div>
          <div className="detail-value">{group.description || 'No description'}</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Default Split Type</div>
          <div className="detail-value">{group.default_split_type}</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Member Count</div>
          <div className="detail-value">
            <span className="badge">{group.member_count} members</span>
          </div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Created</div>
          <div className="detail-value">{new Date(group.created_at).toLocaleString()}</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Updated</div>
          <div className="detail-value">{new Date(group.updated_at).toLocaleString()}</div>
        </div>
      </div>

      <div className="card" style={{ marginTop: '2rem' }}>
        <div className="card-header">
          <h2 className="card-title">Recent Group Expenses</h2>
        </div>
        <div className="card-content">
          {groupExpenses.length === 0 ? (
            <div className="empty-state">
              <h3>No expenses found</h3>
              <p>This group hasn't recorded any expenses yet.</p>
            </div>
          ) : (
            <div>
              {groupExpenses.map((expense) => (
                <div
                  key={expense.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.75rem 0',
                    borderBottom: '1px solid var(--border-light)'
                  }}
                >
                  <div>
                    <div style={{ fontWeight: '500' }}>{expense.description}</div>
                    <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                      {expense.category.name} • {expense.expense_date}
                    </div>
                  </div>
                  <div style={{ fontWeight: '600' }}>${expense.amount.toFixed(2)}</div>
                </div>
              ))}
              <div style={{ marginTop: '1rem' }}>
                <button 
                  className="btn btn-secondary" 
                  onClick={() => navigate('/expenses')}
                >
                  View All Expenses
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {showEditModal && editForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Group</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.name || ''}
                    onChange={(e) => setEditForm({...editForm, name: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.description || ''}
                    onChange={(e) => setEditForm({...editForm, description: e.target.value || undefined})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Default Split Type</label>
                  <select
                    className="form-select"
                    value={editForm.default_split_type || ''}
                    onChange={(e) => setEditForm({...editForm, default_split_type: e.target.value as any})}
                  >
                    {DEFAULT_SPLIT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">Update Group</button>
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

export default GroupDetailPage
import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_expense, update_expense, get_categories, get_groups } from '../api-client'
import type { ExpenseResponse, UpdateExpenseRequest, CategoryResponse, GroupResponse } from '../types'
import { PAYMENT_METHOD_OPTIONS } from '../types'

function ExpenseDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [expense, setExpense] = useState<ExpenseResponse | null>(null)
  const [categories, setCategories] = useState<CategoryResponse[]>([])
  const [groups, setGroups] = useState<GroupResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editForm, setEditForm] = useState<UpdateExpenseRequest | null>(null)

  useEffect(() => {
    if (id) {
      loadExpense()
      loadCategories()
      loadGroups()
    }
  }, [id])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadExpense = async () => {
    if (!id) return
    try {
      setLoading(true)
      const data = await get_expense(id)
      setExpense(data)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadCategories = async () => {
    try {
      const data = await get_categories()
      setCategories(data)
    } catch (err) {
      console.error('Failed to load categories:', err)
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

  const openEditModal = () => {
    if (!expense) return
    setEditForm({
      amount: expense.amount,
      description: expense.description,
      category_id: expense.category.id,
      expense_date: expense.expense_date,
      merchant: expense.merchant,
      payment_method: expense.payment_method,
      tags: expense.tags,
      notes: expense.notes
    })
    setShowEditModal(true)
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!expense || !editForm) return
    try {
      const updatedExpense = await update_expense(expense.id, editForm)
      setExpense(updatedExpense)
      setShowEditModal(false)
      setEditForm(null)
      setToast('Expense updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const getPaymentMethodPill = (method: string) => {
    const className = `pill pill-${method.replace('_', '-')}`
    return <span className={className}>{method.replace('_', ' ')}</span>
  }

  if (loading) return <div className="loading">Loading...</div>
  if (error) return <div className="error">{error}</div>
  if (!expense) return <div className="error">Expense not found</div>

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            ← Back
          </button>
          <div>
            <h1 className="page-title">Expense Details</h1>
            <p className="page-description">{expense.description}</p>
          </div>
        </div>
        <button className="btn btn-primary" onClick={openEditModal}>
          Edit
        </button>
      </div>

      <div className="detail-grid">
        <div className="detail-item">
          <div className="detail-label">Amount</div>
          <div className="detail-value">${expense.amount.toFixed(2)}</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Description</div>
          <div className="detail-value">{expense.description}</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Category</div>
          <div className="detail-value">
            <div style={{ display: 'flex', alignItems: 'center' }}>
              {expense.category.color && (
                <span className="color-dot" style={{ backgroundColor: expense.category.color }}></span>
              )}
              {expense.category.name}
            </div>
          </div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Group</div>
          <div className="detail-value">{expense.group ? expense.group.name : 'No group'}</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Date</div>
          <div className="detail-value">{new Date(expense.expense_date).toLocaleDateString()}</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Merchant</div>
          <div className="detail-value">{expense.merchant || '-'}</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Payment Method</div>
          <div className="detail-value">{getPaymentMethodPill(expense.payment_method)}</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Tags</div>
          <div className="detail-value">
            {expense.tags.length > 0 ? (
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {expense.tags.map((tag, index) => (
                  <span key={index} className="badge">{tag}</span>
                ))}
              </div>
            ) : (
              'No tags'
            )}
          </div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Notes</div>
          <div className="detail-value">{expense.notes || '-'}</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Created</div>
          <div className="detail-value">{new Date(expense.created_at).toLocaleString()}</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Updated</div>
          <div className="detail-value">{new Date(expense.updated_at).toLocaleString()}</div>
        </div>
      </div>

      {showEditModal && editForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Expense</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Amount</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    className="form-input"
                    value={editForm.amount || ''}
                    onChange={(e) => setEditForm({...editForm, amount: Number(e.target.value)})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.description || ''}
                    onChange={(e) => setEditForm({...editForm, description: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select
                    className="form-select"
                    value={editForm.category_id || ''}
                    onChange={(e) => setEditForm({...editForm, category_id: e.target.value})}
                  >
                    <option value="">Select Category</option>
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={editForm.expense_date || ''}
                    onChange={(e) => setEditForm({...editForm, expense_date: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Merchant</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.merchant || ''}
                    onChange={(e) => setEditForm({...editForm, merchant: e.target.value || undefined})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Payment Method</label>
                  <select
                    className="form-select"
                    value={editForm.payment_method || ''}
                    onChange={(e) => setEditForm({...editForm, payment_method: e.target.value as any})}
                  >
                    {PAYMENT_METHOD_OPTIONS.map(method => (
                      <option key={method} value={method}>{method.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.notes || ''}
                    onChange={(e) => setEditForm({...editForm, notes: e.target.value || undefined})}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">Update Expense</button>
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

export default ExpenseDetailPage
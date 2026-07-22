import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_expenses, get_categories, get_groups, create_expense, update_expense, delete_expense } from '../api-client'
import type { ExpenseResponse, ExpenseListParams, CategoryResponse, GroupResponse, CreateExpenseRequest, UpdateExpenseRequest } from '../types'
import { PAYMENT_METHOD_OPTIONS } from '../types'

function ExpensesPage() {
  const navigate = useNavigate()
  const [expenses, setExpenses] = useState<ExpenseResponse[]>([])
  const [categories, setCategories] = useState<CategoryResponse[]>([])
  const [groups, setGroups] = useState<GroupResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<ExpenseListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingExpense, setEditingExpense] = useState<ExpenseResponse | null>(null)
  const [createForm, setCreateForm] = useState<CreateExpenseRequest>({
    amount: 0,
    description: '',
    category_id: '',
    expense_date: new Date().toISOString().split('T')[0],
    payment_method: 'cash'
  })
  const [editForm, setEditForm] = useState<UpdateExpenseRequest | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)

  useEffect(() => {
    loadData()
  }, [filters])

  useEffect(() => {
    loadCategories()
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
      const data = await get_expenses(filters)
      setExpenses(data.data)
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

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newExpense = await create_expense(createForm)
      setExpenses([newExpense, ...expenses])
      setShowCreateModal(false)
      setCreateForm({
        amount: 0,
        description: '',
        category_id: '',
        expense_date: new Date().toISOString().split('T')[0],
        payment_method: 'cash'
      })
      setToast('Expense created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingExpense || !editForm) return
    try {
      const updatedExpense = await update_expense(editingExpense.id, editForm)
      setExpenses(expenses.map(exp => exp.id === editingExpense.id ? updatedExpense : exp))
      setShowEditModal(false)
      setEditingExpense(null)
      setEditForm(null)
      setToast('Expense updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this expense?')) return
    try {
      setDeleting(id)
      await delete_expense(id)
      setExpenses(expenses.filter(exp => exp.id !== id))
      setToast('Expense deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setDeleting(null)
    }
  }

  const openEditModal = (expense: ExpenseResponse) => {
    setEditingExpense(expense)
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

  const getPaymentMethodPill = (method: string) => {
    const className = `pill pill-${method.replace('_', '-')}`
    return <span className={className}>{method.replace('_', ' ')}</span>
  }

  const columns: Column<ExpenseResponse>[] = [
    {
      key: 'expense_date',
      header: 'Date',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    { key: 'description', header: 'Description' },
    {
      key: 'category',
      header: 'Category',
      render: (value: any) => (
        <div style={{ display: 'flex', alignItems: 'center' }}>
          {value.color && <span className="color-dot" style={{ backgroundColor: value.color }}></span>}
          {value.name}
        </div>
      )
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (value) => `$${Number(value).toFixed(2)}`
    },
    {
      key: 'payment_method',
      header: 'Payment Method',
      render: (value) => getPaymentMethodPill(String(value))
    },
    {
      key: 'group',
      header: 'Group',
      render: (value: any) => value ? value.name : '-'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (value, row) => (
        <div className="table-actions">
          <button 
            className="btn btn-sm btn-secondary" 
            onClick={() => navigate(`/expenses/${value}`)}
          >
            View Details
          </button>
          <button 
            className="btn btn-sm btn-secondary" 
            onClick={() => openEditModal(row)}
          >
            Edit
          </button>
          <button 
            className="btn btn-sm btn-danger" 
            onClick={() => handleDelete(String(value))}
            disabled={deleting === String(value)}
          >
            {deleting === String(value) ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Expenses</h1>
        <p className="page-description">Manage your expenses and track spending</p>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Date From</label>
          <input
            type="date"
            className="form-input"
            value={filters.date_from || ''}
            onChange={(e) => setFilters({...filters, date_from: e.target.value || undefined})}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Date To</label>
          <input
            type="date"
            className="form-input"
            value={filters.date_to || ''}
            onChange={(e) => setFilters({...filters, date_to: e.target.value || undefined})}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Category</label>
          <select
            className="form-select"
            value={filters.category_id || ''}
            onChange={(e) => setFilters({...filters, category_id: e.target.value || undefined})}
          >
            <option value="">All Categories</option>
            {categories.map(cat => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>
        </div>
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
          <label className="form-label">Min Amount</label>
          <input
            type="number"
            step="0.01"
            min="0"
            className="form-input"
            value={filters.min_amount || ''}
            onChange={(e) => setFilters({...filters, min_amount: Number(e.target.value) || undefined})}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Max Amount</label>
          <input
            type="number"
            step="0.01"
            min="0"
            className="form-input"
            value={filters.max_amount || ''}
            onChange={(e) => setFilters({...filters, max_amount: Number(e.target.value) || undefined})}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search expenses..."
            value={filters.search || ''}
            onChange={(e) => setFilters({...filters, search: e.target.value || undefined})}
          />
        </div>
        <div className="form-group">
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + Add Expense
          </button>
        </div>
      </div>

      <DataTable
        data={expenses}
        columns={columns}
        loading={loading}
        emptyMessage="No expenses found"
      />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Create Expense</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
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
                  <label className="form-label">Description *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.description}
                    onChange={(e) => setCreateForm({...createForm, description: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Category *</label>
                  <select
                    className="form-select"
                    value={createForm.category_id}
                    onChange={(e) => setCreateForm({...createForm, category_id: e.target.value})}
                    required
                  >
                    <option value="">Select Category</option>
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Group</label>
                  <select
                    className="form-select"
                    value={createForm.group_id || ''}
                    onChange={(e) => setCreateForm({...createForm, group_id: e.target.value || undefined})}
                  >
                    <option value="">No Group</option>
                    {groups.map(group => (
                      <option key={group.id} value={group.id}>{group.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Date *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={createForm.expense_date}
                    onChange={(e) => setCreateForm({...createForm, expense_date: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Merchant</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.merchant || ''}
                    onChange={(e) => setCreateForm({...createForm, merchant: e.target.value || undefined})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Payment Method *</label>
                  <select
                    className="form-select"
                    value={createForm.payment_method}
                    onChange={(e) => setCreateForm({...createForm, payment_method: e.target.value as any})}
                    required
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
                    value={createForm.notes || ''}
                    onChange={(e) => setCreateForm({...createForm, notes: e.target.value || undefined})}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">Create Expense</button>
              </div>
            </form>
          </div>
        </div>
      )}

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

export default ExpensesPage
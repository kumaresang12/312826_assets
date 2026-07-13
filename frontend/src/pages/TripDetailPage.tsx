import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_trip, update_trip, get_expenses, get_budgets, create_expense, update_expense, delete_expense, create_budget, update_budget, delete_budget, get_currencies } from '../api-client'
import type { Trip, Expense, Budget, TripUpdateRequest, ExpenseCreateRequest, ExpenseUpdateRequest, BudgetCreateRequest, BudgetUpdateRequest, Currency } from '../types'
import { EXPENSE_CATEGORY_OPTIONS } from '../types'

export default function TripDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [trip, setTrip] = useState<Trip | null>(null)
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [budgets, setBudgets] = useState<Budget[]>([])
  const [currencies, setCurrencies] = useState<Currency[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'expenses' | 'budgets'>('expenses')
  const [showEditTripModal, setShowEditTripModal] = useState(false)
  const [showCreateExpenseModal, setShowCreateExpenseModal] = useState(false)
  const [showEditExpenseModal, setShowEditExpenseModal] = useState(false)
  const [showCreateBudgetModal, setShowCreateBudgetModal] = useState(false)
  const [showEditBudgetModal, setShowEditBudgetModal] = useState(false)
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null)
  const [editingBudget, setBudget] = useState<Budget | null>(null)
  const [editTripForm, setEditTripForm] = useState<TripUpdateRequest>({})
  const [createExpenseForm, setCreateExpenseForm] = useState<ExpenseCreateRequest>({
    trip_id: id || '',
    amount: 0,
    currency: 'USD',
    category: 'food',
    description: '',
    date: new Date().toISOString().split('T')[0],
    receipt_url: '',
    notes: ''
  })
  const [editExpenseForm, setEditExpenseForm] = useState<ExpenseUpdateRequest>({})
  const [createBudgetForm, setCreateBudgetForm] = useState<BudgetCreateRequest>({
    trip_id: id || '',
    category: 'food',
    amount: 0,
    currency: 'USD'
  })
  const [editBudgetForm, setEditBudgetForm] = useState<BudgetUpdateRequest>({})
  const [updating, setUpdating] = useState(false)
  const [creating, setCreating] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    if (id) {
      loadData()
    }
  }, [id])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadData = async () => {
    if (!id) return
    try {
      setLoading(true)
      const [tripData, expensesData, budgetsData, currenciesData] = await Promise.all([
        get_trip(id),
        get_expenses({ trip_id: id }),
        get_budgets({ trip_id: id }),
        get_currencies()
      ])
      setTrip(tripData)
      setExpenses(expensesData.data)
      setBudgets(budgetsData)
      setCurrencies(currenciesData)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleUpdateTrip = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!trip) return
    try {
      setUpdating(true)
      const updatedTrip = await update_trip(trip.id, editTripForm)
      setTrip(updatedTrip)
      setShowEditTripModal(false)
      setToast('Trip updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setUpdating(false)
    }
  }

  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setCreating(true)
      const newExpense = await create_expense(createExpenseForm)
      setExpenses([...expenses, newExpense])
      setShowCreateExpenseModal(false)
      setCreateExpenseForm({
        trip_id: id || '',
        amount: 0,
        currency: 'USD',
        category: 'food',
        description: '',
        date: new Date().toISOString().split('T')[0],
        receipt_url: '',
        notes: ''
      })
      setToast('Expense created successfully')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setCreating(false)
    }
  }

  const handleUpdateExpense = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingExpense) return
    try {
      setUpdating(true)
      const updatedExpense = await update_expense(editingExpense.id, editExpenseForm)
      setExpenses(expenses.map(exp => exp.id === updatedExpense.id ? updatedExpense : exp))
      setShowEditExpenseModal(false)
      setEditingExpense(null)
      setToast('Expense updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setUpdating(false)
    }
  }

  const handleDeleteExpense = async (expenseId: string) => {
    if (!window.confirm('Are you sure you want to delete this expense?')) return
    try {
      setDeleting(expenseId)
      await delete_expense(expenseId)
      setExpenses(expenses.filter(exp => exp.id !== expenseId))
      setToast('Expense deleted successfully')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setDeleting(null)
    }
  }

  const handleCreateBudget = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setCreating(true)
      const newBudget = await create_budget(createBudgetForm)
      setBudgets([...budgets, newBudget])
      setShowCreateBudgetModal(false)
      setCreateBudgetForm({
        trip_id: id || '',
        category: 'food',
        amount: 0,
        currency: 'USD'
      })
      setToast('Budget created successfully')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setCreating(false)
    }
  }

  const handleUpdateBudget = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingBudget) return
    try {
      setUpdating(true)
      const updatedBudget = await update_budget(editingBudget.id, editBudgetForm)
      setBudgets(budgets.map(budget => budget.id === updatedBudget.id ? updatedBudget : budget))
      setShowEditBudgetModal(false)
      setBudget(null)
      setToast('Budget updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setUpdating(false)
    }
  }

  const handleDeleteBudget = async (budgetId: string) => {
    if (!window.confirm('Are you sure you want to delete this budget?')) return
    try {
      setDeleting(budgetId)
      await delete_budget(budgetId)
      setBudgets(budgets.filter(budget => budget.id !== budgetId))
      setToast('Budget deleted successfully')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setDeleting(null)
    }
  }

  const openEditTripModal = () => {
    if (!trip) return
    setEditTripForm({
      name: trip.name,
      destination: trip.destination,
      start_date: trip.start_date,
      end_date: trip.end_date,
      base_currency: trip.base_currency,
      status: trip.status,
      description: trip.description
    })
    setShowEditTripModal(true)
  }

  const openEditExpenseModal = (expense: Expense) => {
    setEditingExpense(expense)
    setEditExpenseForm({
      amount: expense.amount,
      currency: expense.currency,
      category: expense.category,
      description: expense.description,
      date: expense.date,
      receipt_url: expense.receipt_url,
      notes: expense.notes
    })
    setShowEditExpenseModal(true)
  }

  const openEditBudgetModal = (budget: Budget) => {
    setBudget(budget)
    setEditBudgetForm({
      amount: budget.amount,
      currency: budget.currency
    })
    setShowEditBudgetModal(true)
  }

  const expenseColumns: Column<Expense>[] = [
    { key: 'date', header: 'Date' },
    { key: 'description', header: 'Description' },
    {
      key: 'amount',
      header: 'Amount',
      render: (value, row) => (
        <span className="currency-amount">
          {row.currency} {Number(value).toFixed(2)}
        </span>
      )
    },
    {
      key: 'category',
      header: 'Category',
      render: (value) => (
        <span className={`category-pill category-${value}`}>{String(value)}</span>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => openEditExpenseModal(row)}
          >
            Edit
          </button>
          <button
            className="btn btn-danger btn-sm"
            onClick={() => handleDeleteExpense(row.id)}
            disabled={deleting === row.id}
          >
            {deleting === row.id ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      )
    }
  ]

  const budgetColumns: Column<Budget>[] = [
    {
      key: 'category',
      header: 'Category',
      render: (value) => (
        <span className={`category-pill category-${value}`}>{String(value)}</span>
      )
    },
    {
      key: 'amount',
      header: 'Budget',
      render: (value, row) => (
        <span className="currency-amount">
          {row.currency} {Number(value).toFixed(2)}
        </span>
      )
    },
    {
      key: 'spent_amount',
      header: 'Spent',
      render: (value, row) => (
        <span className="currency-amount">
          {row.currency} {Number(value).toFixed(2)}
        </span>
      )
    },
    {
      key: 'spent_amount',
      header: 'Progress',
      render: (_, row) => {
        const percentage = (row.spent_amount / row.amount) * 100
        const progressClass = percentage <= 80 ? 'progress-good' : percentage <= 100 ? 'progress-warning' : 'progress-danger'
        return (
          <div className="budget-progress">
            <div className="progress-bar">
              <div className={`progress-fill ${progressClass}`} style={{ width: `${Math.min(percentage, 100)}%` }} />
            </div>
            <span className="budget-progress-text">{percentage.toFixed(0)}%</span>
          </div>
        )
      }
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => openEditBudgetModal(row)}
          >
            Edit
          </button>
          <button
            className="btn btn-danger btn-sm"
            onClick={() => handleDeleteBudget(row.id)}
            disabled={deleting === row.id}
          >
            {deleting === row.id ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      )
    }
  ]

  if (loading) {
    return <div className="loading">Loading trip details...</div>
  }

  if (error || !trip) {
    return <div className="error">Error: {error || 'Trip not found'}</div>
  }

  return (
    <div>
      {toast && <div className="toast">{toast}</div>}
      
      <div className="trip-detail-header">
        <div className="page-header">
          <h1 className="page-title">{trip.name}</h1>
          <div>
            <button className="btn btn-secondary" onClick={() => navigate(-1)}>
              ← Back to Trips
            </button>
            <button className="btn btn-primary" onClick={openEditTripModal} style={{ marginLeft: '12px' }}>
              Edit Trip
            </button>
          </div>
        </div>
        
        <div className="trip-info-grid">
          <div className="trip-info-item">
            <div className="trip-info-label">Destination</div>
            <div className="trip-info-value">{trip.destination}</div>
          </div>
          <div className="trip-info-item">
            <div className="trip-info-label">Start Date</div>
            <div className="trip-info-value">{trip.start_date}</div>
          </div>
          <div className="trip-info-item">
            <div className="trip-info-label">End Date</div>
            <div className="trip-info-value">{trip.end_date}</div>
          </div>
          <div className="trip-info-item">
            <div className="trip-info-label">Status</div>
            <div className="trip-info-value">
              <span className={`status-pill status-${trip.status}`}>{trip.status}</span>
            </div>
          </div>
          <div className="trip-info-item">
            <div className="trip-info-label">Base Currency</div>
            <div className="trip-info-value">{trip.base_currency}</div>
          </div>
        </div>
        
        {trip.description && (
          <div className="trip-info-item" style={{ marginTop: '16px' }}>
            <div className="trip-info-label">Description</div>
            <div className="trip-info-value">{trip.description}</div>
          </div>
        )}
      </div>

      <div className="section-tabs">
        <div 
          className={`section-tab ${activeTab === 'expenses' ? 'active' : ''}`}
          onClick={() => setActiveTab('expenses')}
        >
          Expenses ({expenses.length})
        </div>
        <div 
          className={`section-tab ${activeTab === 'budgets' ? 'active' : ''}`}
          onClick={() => setActiveTab('budgets')}
        >
          Budgets ({budgets.length})
        </div>
      </div>

      {activeTab === 'expenses' && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Expenses</h2>
            <button className="btn btn-primary" onClick={() => setShowCreateExpenseModal(true)}>
              + Add Expense
            </button>
          </div>
          <DataTable data={expenses} columns={expenseColumns} />
        </div>
      )}

      {activeTab === 'budgets' && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Budgets</h2>
            <button className="btn btn-primary" onClick={() => setShowCreateBudgetModal(true)}>
              + Add Budget
            </button>
          </div>
          <DataTable data={budgets} columns={budgetColumns} />
        </div>
      )}

      {showEditTripModal && (
        <div className="modal-overlay" onClick={() => setShowEditTripModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Trip</h2>
            </div>
            <div className="modal-body">
              <form onSubmit={handleUpdateTrip}>
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editTripForm.name || ''}
                    onChange={(e) => setEditTripForm({...editTripForm, name: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Destination</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editTripForm.destination || ''}
                    onChange={(e) => setEditTripForm({...editTripForm, destination: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Start Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={editTripForm.start_date || ''}
                    onChange={(e) => setEditTripForm({...editTripForm, start_date: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">End Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={editTripForm.end_date || ''}
                    onChange={(e) => setEditTripForm({...editTripForm, end_date: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-input"
                    value={editTripForm.status || ''}
                    onChange={(e) => setEditTripForm({...editTripForm, status: e.target.value as any})}
                  >
                    <option value="upcoming">Upcoming</option>
                    <option value="active">Active</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowEditTripModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={updating}>
                    {updating ? 'Updating...' : 'Update Trip'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {showCreateExpenseModal && (
        <div className="modal-overlay" onClick={() => setShowCreateExpenseModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Expense</h2>
            </div>
            <div className="modal-body">
              <form onSubmit={handleCreateExpense}>
                <div className="form-group">
                  <label className="form-label">Amount *</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-input"
                    value={createExpenseForm.amount}
                    onChange={(e) => setCreateExpenseForm({...createExpenseForm, amount: Number(e.target.value)})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Currency *</label>
                  <select
                    className="form-input"
                    value={createExpenseForm.currency}
                    onChange={(e) => setCreateExpenseForm({...createExpenseForm, currency: e.target.value})}
                    required
                  >
                    {currencies.map(currency => (
                      <option key={currency.code} value={currency.code}>
                        {currency.code} - {currency.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Category *</label>
                  <select
                    className="form-input"
                    value={createExpenseForm.category}
                    onChange={(e) => setCreateExpenseForm({...createExpenseForm, category: e.target.value as any})}
                    required
                  >
                    {EXPENSE_CATEGORY_OPTIONS.map(category => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Description *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createExpenseForm.description}
                    onChange={(e) => setCreateExpenseForm({...createExpenseForm, description: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Date *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={createExpenseForm.date}
                    onChange={(e) => setCreateExpenseForm({...createExpenseForm, date: e.target.value})}
                    required
                  />
                </div>
                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowCreateExpenseModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={creating}>
                    {creating ? 'Creating...' : 'Add Expense'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {showCreateBudgetModal && (
        <div className="modal-overlay" onClick={() => setShowCreateBudgetModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Budget</h2>
            </div>
            <div className="modal-body">
              <form onSubmit={handleCreateBudget}>
                <div className="form-group">
                  <label className="form-label">Category *</label>
                  <select
                    className="form-input"
                    value={createBudgetForm.category}
                    onChange={(e) => setCreateBudgetForm({...createBudgetForm, category: e.target.value as any})}
                    required
                  >
                    {EXPENSE_CATEGORY_OPTIONS.map(category => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Amount *</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-input"
                    value={createBudgetForm.amount}
                    onChange={(e) => setCreateBudgetForm({...createBudgetForm, amount: Number(e.target.value)})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Currency *</label>
                  <select
                    className="form-input"
                    value={createBudgetForm.currency}
                    onChange={(e) => setCreateBudgetForm({...createBudgetForm, currency: e.target.value})}
                    required
                  >
                    {currencies.map(currency => (
                      <option key={currency.code} value={currency.code}>
                        {currency.code} - {currency.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowCreateBudgetModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={creating}>
                    {creating ? 'Creating...' : 'Add Budget'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
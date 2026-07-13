import { useEffect, useState } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_expenses, create_expense, update_expense, delete_expense, get_trips, get_currencies } from '../api-client'
import type { Expense, ExpenseCreateRequest, ExpenseUpdateRequest, Trip, Currency } from '../types'
import { EXPENSE_CATEGORY_OPTIONS } from '../types'

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [trips, setTrips] = useState<Trip[]>([])
  const [currencies, setCurrencies] = useState<Currency[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tripFilter, setTripFilter] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [currencyFilter, setCurrencyFilter] = useState('')
  const [dateFromFilter, setDateFromFilter] = useState('')
  const [dateToFilter, setDateToFilter] = useState('')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null)
  const [createForm, setCreateForm] = useState<ExpenseCreateRequest>({
    trip_id: '',
    amount: 0,
    currency: 'USD',
    category: 'food',
    description: '',
    date: new Date().toISOString().split('T')[0],
    receipt_url: '',
    notes: ''
  })
  const [editForm, setEditForm] = useState<ExpenseUpdateRequest>({})
  const [creating, setCreating] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    loadExpenses()
  }, [tripFilter, categoryFilter, currencyFilter, dateFromFilter, dateToFilter])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadData = async () => {
    await Promise.all([loadExpenses(), loadTrips(), loadCurrencies()])
  }

  const loadExpenses = async () => {
    try {
      setLoading(true)
      const params: any = {}
      if (tripFilter) params.trip_id = tripFilter
      if (categoryFilter) params.category = categoryFilter
      if (currencyFilter) params.currency = currencyFilter
      if (dateFromFilter) params.date_from = dateFromFilter
      if (dateToFilter) params.date_to = dateToFilter
      
      const data = await get_expenses(params)
      setExpenses(data.data)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadTrips = async () => {
    try {
      const data = await get_trips()
      setTrips(data.data)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const loadCurrencies = async () => {
    try {
      const data = await get_currencies()
      setCurrencies(data)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setCreating(true)
      const newExpense = await create_expense(createForm)
      setExpenses([...expenses, newExpense])
      setShowCreateModal(false)
      setCreateForm({
        trip_id: '',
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

  const handleEditExpense = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingExpense) return
    try {
      setUpdating(true)
      const updatedExpense = await update_expense(editingExpense.id, editForm)
      setExpenses(expenses.map(expense => expense.id === updatedExpense.id ? updatedExpense : expense))
      setShowEditModal(false)
      setEditingExpense(null)
      setEditForm({})
      setToast('Expense updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setUpdating(false)
    }
  }

  const handleDeleteExpense = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this expense?')) return
    try {
      setDeleting(id)
      await delete_expense(id)
      setExpenses(expenses.filter(expense => expense.id !== id))
      setToast('Expense deleted successfully')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setDeleting(null)
    }
  }

  const openEditModal = (expense: Expense) => {
    setEditingExpense(expense)
    setEditForm({
      amount: expense.amount,
      currency: expense.currency,
      category: expense.category,
      description: expense.description,
      date: expense.date,
      receipt_url: expense.receipt_url,
      notes: expense.notes
    })
    setShowEditModal(true)
  }

  const getTripName = (tripId: string) => {
    const trip = trips.find(t => t.id === tripId)
    return trip ? trip.name : 'Unknown Trip'
  }

  const columns: Column<Expense>[] = [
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
      key: 'trip_id',
      header: 'Trip',
      render: (value) => getTripName(String(value))
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => openEditModal(row)}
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

  if (loading && expenses.length === 0) {
    return <div className="loading">Loading expenses...</div>
  }

  if (error && expenses.length === 0) {
    return <div className="error">Error: {error}</div>
  }

  return (
    <div>
      {toast && <div className="toast">{toast}</div>}
      
      <div className="page-header">
        <h1 className="page-title">Expenses</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Expense
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Trip</label>
          <select
            className="select"
            value={tripFilter}
            onChange={(e) => setTripFilter(e.target.value)}
          >
            <option value="">All Trips</option>
            {trips.map(trip => (
              <option key={trip.id} value={trip.id}>
                {trip.name}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Category</label>
          <select
            className="select"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="">All Categories</option>
            {EXPENSE_CATEGORY_OPTIONS.map(category => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Currency</label>
          <select
            className="select"
            value={currencyFilter}
            onChange={(e) => setCurrencyFilter(e.target.value)}
          >
            <option value="">All Currencies</option>
            {currencies.map(currency => (
              <option key={currency.code} value={currency.code}>
                {currency.code}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Date From</label>
          <input
            type="date"
            className="input"
            value={dateFromFilter}
            onChange={(e) => setDateFromFilter(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Date To</label>
          <input
            type="date"
            className="input"
            value={dateToFilter}
            onChange={(e) => setDateToFilter(e.target.value)}
          />
        </div>
      </div>

      <div className="card">
        <DataTable data={expenses} columns={columns} />
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create New Expense</h2>
            </div>
            <div className="modal-body">
              <form onSubmit={handleCreateExpense}>
                <div className="form-group">
                  <label className="form-label">Trip *</label>
                  <select
                    className="form-input"
                    value={createForm.trip_id}
                    onChange={(e) => setCreateForm({...createForm, trip_id: e.target.value})}
                    required
                  >
                    <option value="">Select Trip</option>
                    {trips.map(trip => (
                      <option key={trip.id} value={trip.id}>
                        {trip.name}
                      </option>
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
                    onChange={(e) => setCreateForm({...createForm, amount: Number(e.target.value)})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Currency *</label>
                  <select
                    className="form-input"
                    value={createForm.currency}
                    onChange={(e) => setCreateForm({...createForm, currency: e.target.value})}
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
                    value={createForm.category}
                    onChange={(e) => setCreateForm({...createForm, category: e.target.value as any})}
                    required
                  >
                    {EXPENSE_CATEGORY_OPTIONS.map(category => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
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
                  <label className="form-label">Date *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={createForm.date}
                    onChange={(e) => setCreateForm({...createForm, date: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Receipt URL</label>
                  <input
                    type="url"
                    className="form-input"
                    value={createForm.receipt_url || ''}
                    onChange={(e) => setCreateForm({...createForm, receipt_url: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-input"
                    value={createForm.notes || ''}
                    onChange={(e) => setCreateForm({...createForm, notes: e.target.value})}
                    rows={3}
                  />
                </div>
                <div className="form-actions">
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
                    disabled={creating}
                  >
                    {creating ? 'Creating...' : 'Create Expense'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {showEditModal && editingExpense && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Expense</h2>
            </div>
            <div className="modal-body">
              <form onSubmit={handleEditExpense}>
                <div className="form-group">
                  <label className="form-label">Amount</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-input"
                    value={editForm.amount || ''}
                    onChange={(e) => setEditForm({...editForm, amount: Number(e.target.value)})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Currency</label>
                  <select
                    className="form-input"
                    value={editForm.currency || ''}
                    onChange={(e) => setEditForm({...editForm, currency: e.target.value})}
                  >
                    {currencies.map(currency => (
                      <option key={currency.code} value={currency.code}>
                        {currency.code} - {currency.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select
                    className="form-input"
                    value={editForm.category || ''}
                    onChange={(e) => setEditForm({...editForm, category: e.target.value as any})}
                  >
                    {EXPENSE_CATEGORY_OPTIONS.map(category => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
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
                  <label className="form-label">Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={editForm.date || ''}
                    onChange={(e) => setEditForm({...editForm, date: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Receipt URL</label>
                  <input
                    type="url"
                    className="form-input"
                    value={editForm.receipt_url || ''}
                    onChange={(e) => setEditForm({...editForm, receipt_url: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-input"
                    value={editForm.notes || ''}
                    onChange={(e) => setEditForm({...editForm, notes: e.target.value})}
                    rows={3}
                  />
                </div>
                <div className="form-actions">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setShowEditModal(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={updating}
                  >
                    {updating ? 'Updating...' : 'Update Expense'}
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
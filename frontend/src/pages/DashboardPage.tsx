import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_trips, get_expenses, create_trip, get_currencies } from '../api-client'
import type { Trip, Expense, TripCreateRequest, Currency, TRIP_STATUS_OPTIONS } from '../types'

export default function DashboardPage() {
  const navigate = useNavigate()
  const [trips, setTrips] = useState<Trip[]>([])
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [currencies, setCurrencies] = useState<Currency[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [createForm, setCreateForm] = useState<TripCreateRequest>({
    name: '',
    destination: '',
    start_date: '',
    end_date: '',
    base_currency: 'USD',
    description: ''
  })
  const [creating, setCreating] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    loadData()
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
      const [tripsRes, expensesRes, currenciesRes] = await Promise.all([
        get_trips({ page: 1, page_size: 5 }),
        get_expenses({ page: 1, page_size: 10 }),
        get_currencies()
      ])
      setTrips(tripsRes.data)
      setExpenses(expensesRes.data)
      setCurrencies(currenciesRes)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateTrip = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setCreating(true)
      await create_trip(createForm)
      setShowCreateModal(false)
      setCreateForm({
        name: '',
        destination: '',
        start_date: '',
        end_date: '',
        base_currency: 'USD',
        description: ''
      })
      setToast('Trip created successfully')
      loadData()
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setCreating(false)
    }
  }

  const tripColumns: Column<Trip>[] = [
    { key: 'name', header: 'Name' },
    { key: 'destination', header: 'Destination' },
    { key: 'start_date', header: 'Start Date' },
    { key: 'end_date', header: 'End Date' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>{String(value)}</span>
      )
    },
    { key: 'base_currency', header: 'Currency' }
  ]

  const totalExpenses = expenses.reduce((sum, expense) => sum + expense.amount, 0)
  const activeTrips = trips.filter(trip => trip.status === 'active').length
  const upcomingTrips = trips.filter(trip => trip.status === 'upcoming').length

  if (loading) {
    return <div className="loading">Loading dashboard...</div>
  }

  if (error) {
    return <div className="error">Error: {error}</div>
  }

  return (
    <div>
      {toast && <div className="toast">{toast}</div>}
      
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Trip
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Active Trips</div>
          <div className="stat-value">{activeTrips}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Upcoming Trips</div>
          <div className="stat-value">{upcomingTrips}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Expenses</div>
          <div className="stat-value">{totalExpenses.toFixed(2)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Recent Expenses</div>
          <div className="stat-value">{expenses.length}</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Recent Trips</h2>
          <button className="btn btn-secondary" onClick={() => navigate('/trips')}>
            View All
          </button>
        </div>
        <DataTable 
          data={trips.map(trip => ({...trip, onClick: () => navigate(`/trips/${trip.id}`)}))} 
          columns={tripColumns}
        />
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Recent Expenses</h2>
          <button className="btn btn-secondary" onClick={() => navigate('/expenses')}>
            View All
          </button>
        </div>
        {expenses.length > 0 ? (
          <DataTable 
            data={expenses.slice(0, 5)} 
            columns={[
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
              }
            ]}
          />
        ) : (
          <div className="empty-state">
            <h3>No expenses yet</h3>
            <p>Start tracking your travel expenses</p>
          </div>
        )}
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create New Trip</h2>
            </div>
            <div className="modal-body">
              <form onSubmit={handleCreateTrip}>
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.name}
                    onChange={(e) => setCreateForm({...createForm, name: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Destination *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.destination}
                    onChange={(e) => setCreateForm({...createForm, destination: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Start Date *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={createForm.start_date}
                    onChange={(e) => setCreateForm({...createForm, start_date: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">End Date *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={createForm.end_date}
                    onChange={(e) => setCreateForm({...createForm, end_date: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Base Currency *</label>
                  <select
                    className="form-input"
                    value={createForm.base_currency}
                    onChange={(e) => setCreateForm({...createForm, base_currency: e.target.value})}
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
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-input"
                    value={createForm.description || ''}
                    onChange={(e) => setCreateForm({...createForm, description: e.target.value})}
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
                    {creating ? 'Creating...' : 'Create Trip'}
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
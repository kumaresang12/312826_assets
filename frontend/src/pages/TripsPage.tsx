import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_trips, create_trip, update_trip, delete_trip, get_currencies } from '../api-client'
import type { Trip, TripCreateRequest, TripUpdateRequest, Currency, TRIP_STATUS_OPTIONS } from '../types'

export default function TripsPage() {
  const navigate = useNavigate()
  const [trips, setTrips] = useState<Trip[]>([])
  const [currencies, setCurrencies] = useState<Currency[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState('')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingTrip, setEditingTrip] = useState<Trip | null>(null)
  const [createForm, setCreateForm] = useState<TripCreateRequest>({
    name: '',
    destination: '',
    start_date: '',
    end_date: '',
    base_currency: 'USD',
    description: ''
  })
  const [editForm, setEditForm] = useState<TripUpdateRequest>({})
  const [creating, setCreating] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    loadData()
    loadCurrencies()
  }, [])

  useEffect(() => {
    loadTrips()
  }, [statusFilter])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadData = async () => {
    await Promise.all([loadTrips(), loadCurrencies()])
  }

  const loadTrips = async () => {
    try {
      setLoading(true)
      const params = statusFilter ? { status: statusFilter } : {}
      const data = await get_trips(params)
      setTrips(data.data)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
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

  const handleCreateTrip = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setCreating(true)
      const newTrip = await create_trip(createForm)
      setTrips([...trips, newTrip])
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
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setCreating(false)
    }
  }

  const handleEditTrip = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingTrip) return
    try {
      setUpdating(true)
      const updatedTrip = await update_trip(editingTrip.id, editForm)
      setTrips(trips.map(trip => trip.id === updatedTrip.id ? updatedTrip : trip))
      setShowEditModal(false)
      setEditingTrip(null)
      setEditForm({})
      setToast('Trip updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setUpdating(false)
    }
  }

  const handleDeleteTrip = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this trip?')) return
    try {
      setDeleting(id)
      await delete_trip(id)
      setTrips(trips.filter(trip => trip.id !== id))
      setToast('Trip deleted successfully')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setDeleting(null)
    }
  }

  const openEditModal = (trip: Trip) => {
    setEditingTrip(trip)
    setEditForm({
      name: trip.name,
      destination: trip.destination,
      start_date: trip.start_date,
      end_date: trip.end_date,
      base_currency: trip.base_currency,
      status: trip.status,
      description: trip.description
    })
    setShowEditModal(true)
  }

  const columns: Column<Trip>[] = [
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
    { key: 'base_currency', header: 'Base Currency' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => navigate(`/trips/${row.id}`)}
          >
            View Details
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => openEditModal(row)}
          >
            Edit
          </button>
          <button
            className="btn btn-danger btn-sm"
            onClick={() => handleDeleteTrip(row.id)}
            disabled={deleting === row.id}
          >
            {deleting === row.id ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      )
    }
  ]

  if (loading && trips.length === 0) {
    return <div className="loading">Loading trips...</div>
  }

  if (error && trips.length === 0) {
    return <div className="error">Error: {error}</div>
  }

  return (
    <div>
      {toast && <div className="toast">{toast}</div>}
      
      <div className="page-header">
        <h1 className="page-title">Trips</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Trip
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All</option>
            <option value="upcoming">Upcoming</option>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
          </select>
        </div>
      </div>

      <div className="card">
        <DataTable data={trips} columns={columns} />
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

      {showEditModal && editingTrip && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Trip</h2>
            </div>
            <div className="modal-body">
              <form onSubmit={handleEditTrip}>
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
                  <label className="form-label">Destination</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.destination || ''}
                    onChange={(e) => setEditForm({...editForm, destination: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Start Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={editForm.start_date || ''}
                    onChange={(e) => setEditForm({...editForm, start_date: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">End Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={editForm.end_date || ''}
                    onChange={(e) => setEditForm({...editForm, end_date: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Base Currency</label>
                  <select
                    className="form-input"
                    value={editForm.base_currency || ''}
                    onChange={(e) => setEditForm({...editForm, base_currency: e.target.value})}
                  >
                    {currencies.map(currency => (
                      <option key={currency.code} value={currency.code}>
                        {currency.code} - {currency.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-input"
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm({...editForm, status: e.target.value as any})}
                  >
                    <option value="upcoming">Upcoming</option>
                    <option value="active">Active</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-input"
                    value={editForm.description || ''}
                    onChange={(e) => setEditForm({...editForm, description: e.target.value})}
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
                    {updating ? 'Updating...' : 'Update Trip'}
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
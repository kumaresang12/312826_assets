import { useState, useEffect } from 'react'
import { get_reservations, create_reservation } from '../api-client'
import type { Reservation, ReservationListParams, ReservationCreateRequest } from '../types'
import { RESERVATION_STATUS_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function ReservationsPage() {
  const [reservations, setReservations] = useState<Reservation[]>([])
  const [loading, setLoading] = useState(false)
  const [filters, setFilters] = useState<ReservationListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [createForm, setCreateForm] = useState<ReservationCreateRequest>({
    guest_id: '',
    check_in_date: '',
    check_out_date: '',
    room_type_id: '',
    base_rate: 0,
    total_reserved_amount: 0,
  })
  const [toast, setToast] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  const loadReservations = async (params: ReservationListParams = {}) => {
    setLoading(true)
    try {
      const response = await get_reservations(params)
      setReservations(response.items)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadReservations(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setActionLoading('create')
    try {
      const newReservation = await create_reservation(createForm)
      setReservations([...reservations, newReservation])
      setShowCreateModal(false)
      setCreateForm({
        guest_id: '',
        check_in_date: '',
        check_out_date: '',
        room_type_id: '',
        base_rate: 0,
        total_reserved_amount: 0,
      })
      setToast('Reservation created successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setActionLoading(null)
    }
  }

  const columns: Column<Reservation>[] = [
    { key: 'confirmation_number', header: 'Confirmation' },
    { key: 'guest_id', header: 'Guest ID' },
    { 
      key: 'check_in_date', 
      header: 'Check In',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    { 
      key: 'check_out_date', 
      header: 'Check Out',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    },
    { 
      key: 'total_reserved_amount', 
      header: 'Amount',
      render: (value) => <span className="currency">${Number(value).toFixed(2)}</span>
    }
  ]

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Reservations</h1>
        <div className="page-actions">
          <button 
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + Add Reservation
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any || undefined })}
          >
            <option value="">All</option>
            {RESERVATION_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Check In Date</label>
          <input
            type="date"
            className="input"
            value={filters.check_in_date || ''}
            onChange={(e) => setFilters({ ...filters, check_in_date: e.target.value || undefined })}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Check Out Date</label>
          <input
            type="date"
            className="input"
            value={filters.check_out_date || ''}
            onChange={(e) => setFilters({ ...filters, check_out_date: e.target.value || undefined })}
          />
        </div>
      </div>

      <DataTable
        data={reservations}
        columns={columns}
        loading={loading}
        emptyMessage="No reservations found"
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Reservation</h2>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Guest ID *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.guest_id}
                    onChange={(e) => setCreateForm({ ...createForm, guest_id: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Check In Date *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={createForm.check_in_date}
                    onChange={(e) => setCreateForm({ ...createForm, check_in_date: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Check Out Date *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={createForm.check_out_date}
                    onChange={(e) => setCreateForm({ ...createForm, check_out_date: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Room Type ID *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.room_type_id}
                    onChange={(e) => setCreateForm({ ...createForm, room_type_id: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Base Rate *</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-input"
                    value={createForm.base_rate}
                    onChange={(e) => setCreateForm({ ...createForm, base_rate: Number(e.target.value) })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Total Reserved Amount *</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-input"
                    value={createForm.total_reserved_amount}
                    onChange={(e) => setCreateForm({ ...createForm, total_reserved_amount: Number(e.target.value) })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-input"
                    value={createForm.notes || ''}
                    onChange={(e) => setCreateForm({ ...createForm, notes: e.target.value })}
                    rows={3}
                  />
                </div>
              </div>
              <div className="modal-footer">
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
                  disabled={actionLoading === 'create'}
                >
                  {actionLoading === 'create' ? 'Creating...' : 'Create'}
                </button>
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
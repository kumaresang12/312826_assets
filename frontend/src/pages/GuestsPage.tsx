import { useState, useEffect } from 'react'
import { get_guests, create_guest, update_guest, checkin_guest } from '../api-client'
import type { Guest, GuestListParams, GuestCreateRequest, GuestUpdateRequest, CheckInRequest } from '../types'
import { ID_TYPE_OPTIONS, GUEST_STATUS_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function GuestsPage() {
  const [guests, setGuests] = useState<Guest[]>([])
  const [loading, setLoading] = useState(false)
  const [filters, setFilters] = useState<GuestListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showCheckinModal, setShowCheckinModal] = useState(false)
  const [selectedGuest, setSelectedGuest] = useState<Guest | null>(null)
  const [createForm, setCreateForm] = useState<GuestCreateRequest>({
    email: '',
    first_name: '',
    last_name: '',
  })
  const [editForm, setEditForm] = useState<GuestUpdateRequest>({})
  const [checkinForm, setCheckinForm] = useState<CheckInRequest>({ room_id: '' })
  const [toast, setToast] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null)

  const loadGuests = async (params: GuestListParams = {}) => {
    setLoading(true)
    try {
      const response = await get_guests(params)
      setGuests(response.items)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadGuests(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce)
    const timer = setTimeout(() => {
      setFilters({ ...filters, search: value })
    }, 300)
    setSearchDebounce(timer)
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setActionLoading('create')
    try {
      const newGuest = await create_guest(createForm)
      setGuests([...guests, newGuest])
      setShowCreateModal(false)
      setCreateForm({ email: '', first_name: '', last_name: '' })
      setToast('Guest created successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setActionLoading(null)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedGuest) return
    setActionLoading('edit')
    try {
      const updatedGuest = await update_guest(selectedGuest.id, editForm)
      setGuests(guests.map(g => g.id === selectedGuest.id ? updatedGuest : g))
      setShowEditModal(false)
      setSelectedGuest(null)
      setEditForm({})
      setToast('Guest updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setActionLoading(null)
    }
  }

  const handleCheckinSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedGuest) return
    setActionLoading('checkin')
    try {
      await checkin_guest(selectedGuest.id, checkinForm)
      setShowCheckinModal(false)
      setSelectedGuest(null)
      setCheckinForm({ room_id: '' })
      setToast('Guest checked in successfully')
      loadGuests(filters)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setActionLoading(null)
    }
  }

  const openEditModal = (guest: Guest) => {
    setSelectedGuest(guest)
    setEditForm({
      email: guest.email,
      phone: guest.phone || '',
      first_name: guest.first_name,
      last_name: guest.last_name,
      date_of_birth: guest.date_of_birth || '',
      nationality: guest.nationality || '',
      id_type: guest.id_type || undefined,
      id_number: guest.id_number || '',
      emergency_contact_name: guest.emergency_contact_name || '',
      emergency_contact_phone: guest.emergency_contact_phone || '',
    })
    setShowEditModal(true)
  }

  const openCheckinModal = (guest: Guest) => {
    setSelectedGuest(guest)
    setShowCheckinModal(true)
  }

  const columns: Column<Guest>[] = [
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    { key: 'nationality', header: 'Nationality' },
    { 
      key: 'created_at', 
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, guest) => (
        <div style={{ display: 'flex', gap: '8px' }}>
          <button 
            className="btn btn-secondary btn-sm"
            onClick={() => openEditModal(guest)}
          >
            Edit
          </button>
          <button 
            className="btn btn-success btn-sm"
            onClick={() => openCheckinModal(guest)}
          >
            Check In
          </button>
        </div>
      )
    }
  ]

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Guests</h1>
        <div className="page-actions">
          <button 
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + Add Guest
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search guests..."
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any || undefined })}
          >
            <option value="">All</option>
            {GUEST_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      <DataTable
        data={guests}
        columns={columns}
        loading={loading}
        emptyMessage="No guests found"
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Guest</h2>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    value={createForm.email}
                    onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.first_name}
                    onChange={(e) => setCreateForm({ ...createForm, first_name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.last_name}
                    onChange={(e) => setCreateForm({ ...createForm, last_name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={createForm.phone || ''}
                    onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">ID Type</label>
                  <select
                    className="form-input"
                    value={createForm.id_type || ''}
                    onChange={(e) => setCreateForm({ ...createForm, id_type: e.target.value as any })}
                  >
                    <option value="">Select ID Type</option>
                    {ID_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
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

      {showEditModal && selectedGuest && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Guest</h2>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={editForm.email || ''}
                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.first_name || ''}
                    onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.last_name || ''}
                    onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={editForm.phone || ''}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Nationality</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.nationality || ''}
                    onChange={(e) => setEditForm({ ...editForm, nationality: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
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
                  disabled={actionLoading === 'edit'}
                >
                  {actionLoading === 'edit' ? 'Updating...' : 'Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showCheckinModal && selectedGuest && (
        <div className="modal-overlay" onClick={() => setShowCheckinModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Check In Guest</h2>
            </div>
            <form onSubmit={handleCheckinSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Room ID *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={checkinForm.room_id}
                    onChange={(e) => setCheckinForm({ ...checkinForm, room_id: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-input"
                    value={checkinForm.notes || ''}
                    onChange={(e) => setCheckinForm({ ...checkinForm, notes: e.target.value })}
                    rows={3}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setShowCheckinModal(false)}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-success"
                  disabled={actionLoading === 'checkin'}
                >
                  {actionLoading === 'checkin' ? 'Checking In...' : 'Check In'}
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
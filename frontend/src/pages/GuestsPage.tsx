import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_guests, create_guest, update_guest, delete_guest } from '../api-client'
import type { GuestResponse, GuestRequest, GuestListParams } from '../types'
import { GUEST_STATUS_OPTIONS } from '../types'

export default function GuestsPage() {
  const [guests, setGuests] = useState<GuestResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [editGuest, setEditGuest] = useState<GuestResponse | null>(null)
  const [filters, setFilters] = useState<GuestListParams>({})
  const [form, setForm] = useState<GuestRequest>({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    vip_status: false
  })

  const loadGuests = async (params: GuestListParams = {}) => {
    try {
      setError(null)
      const data = await get_guests(params)
      setGuests(data.guests)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadGuests(filters)
  }, [filters])

  const handleCreate = async () => {
    try {
      const newGuest = await create_guest(form)
      setGuests([newGuest, ...guests])
      setShowModal(false)
      setForm({ first_name: '', last_name: '', email: '', phone: '', vip_status: false })
      setToast('Guest created successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleEdit = async () => {
    if (!editGuest) return
    try {
      const updated = await update_guest(editGuest.id, form)
      setGuests(guests.map(g => g.id === editGuest.id ? updated : g))
      setShowModal(false)
      setEditGuest(null)
      setToast('Guest updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this guest?')) return
    try {
      await delete_guest(id)
      setGuests(guests.filter(g => g.id !== id))
      setToast('Guest deleted successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const openCreateModal = () => {
    setForm({ first_name: '', last_name: '', email: '', phone: '', vip_status: false })
    setEditGuest(null)
    setShowModal(true)
  }

  const openEditModal = (guest: GuestResponse) => {
    setForm({
      first_name: guest.first_name,
      last_name: guest.last_name,
      email: guest.email,
      phone: guest.phone,
      id_number: guest.id_number,
      nationality: guest.nationality,
      date_of_birth: guest.date_of_birth,
      address: guest.address,
      vip_status: guest.vip_status,
      preferences: guest.preferences
    })
    setEditGuest(guest)
    setShowModal(true)
  }

  const columns: Column<GuestResponse>[] = [
    {
      key: 'first_name',
      header: 'Name',
      render: (_, row) => `${row.first_name} ${row.last_name}`
    },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    { key: 'nationality', header: 'Nationality' },
    {
      key: 'vip_status',
      header: 'VIP',
      render: (value) => value ? <span className="vip-badge">VIP</span> : null
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`status-pill status-${value}`}>{String(value)}</span>
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="button button-sm" onClick={() => openEditModal(row)}>
            ✏️ Edit
          </button>
          <button className="button button-sm button-danger" onClick={() => handleDelete(row.id)}>
            🗑️ Delete
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Guests</h1>
        <button className="button" onClick={openCreateModal}>
          + Add Guest
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            className="filter-input"
            type="text"
            placeholder="Search guests..."
            value={filters.search || ''}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="filter-input"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any })}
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

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editGuest ? 'Edit Guest' : 'Add Guest'}</h2>
              <button onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">First Name *</label>
                <input
                  className="form-input"
                  type="text"
                  value={form.first_name}
                  onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name *</label>
                <input
                  className="form-input"
                  type="text"
                  value={form.last_name}
                  onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input
                  className="form-input"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Phone *</label>
                <input
                  className="form-input"
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">ID Number</label>
                <input
                  className="form-input"
                  type="text"
                  value={form.id_number || ''}
                  onChange={(e) => setForm({ ...form, id_number: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Nationality</label>
                <input
                  className="form-input"
                  type="text"
                  value={form.nationality || ''}
                  onChange={(e) => setForm({ ...form, nationality: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Date of Birth</label>
                <input
                  className="form-input"
                  type="date"
                  value={form.date_of_birth || ''}
                  onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <textarea
                  className="form-input form-textarea"
                  value={form.address || ''}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </div>
              <div className="form-group">
                <div className="checkbox-group">
                  <input
                    className="form-checkbox"
                    type="checkbox"
                    checked={form.vip_status || false}
                    onChange={(e) => setForm({ ...form, vip_status: e.target.checked })}
                  />
                  <label className="form-label">VIP Status</label>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Preferences</label>
                <textarea
                  className="form-input form-textarea"
                  value={form.preferences || ''}
                  onChange={(e) => setForm({ ...form, preferences: e.target.value })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="button button-secondary" onClick={() => setShowModal(false)}>
                Cancel
              </button>
              <button 
                className="button" 
                onClick={editGuest ? handleEdit : handleCreate}
              >
                {editGuest ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast toast-success">
          {toast}
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  )
}
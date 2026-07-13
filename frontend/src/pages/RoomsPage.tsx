import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_rooms, create_room, update_room } from '../api-client'
import type { RoomResponse, RoomRequest, RoomListParams } from '../types'
import { ROOM_STATUS_OPTIONS, ROOM_TYPE_OPTIONS } from '../types'

export default function RoomsPage() {
  const [rooms, setRooms] = useState<RoomResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [editRoom, setEditRoom] = useState<RoomResponse | null>(null)
  const [filters, setFilters] = useState<RoomListParams>({ status: [] })
  const [form, setForm] = useState<RoomRequest>({
    room_number: '',
    room_type: 'single',
    floor: 1,
    capacity: 2,
    rate: 0,
    amenities: []
  })

  const loadRooms = async (params: RoomListParams = {}) => {
    try {
      setError(null)
      const data = await get_rooms(params)
      setRooms(data.rooms)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadRooms(filters)
  }, [filters])

  const handleCreate = async () => {
    try {
      const newRoom = await create_room(form)
      setRooms([newRoom, ...rooms])
      setShowModal(false)
      setForm({ room_number: '', room_type: 'single', floor: 1, capacity: 2, rate: 0, amenities: [] })
      setToast('Room created successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleEdit = async () => {
    if (!editRoom) return
    try {
      const updated = await update_room(editRoom.id, form)
      setRooms(rooms.map(r => r.id === editRoom.id ? updated : r))
      setShowModal(false)
      setEditRoom(null)
      setToast('Room updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleStatusFilter = (status: string) => {
    const currentStatuses = filters.status || []
    const newStatuses = currentStatuses.includes(status)
      ? currentStatuses.filter(s => s !== status)
      : [...currentStatuses, status]
    setFilters({ ...filters, status: newStatuses })
  }

  const openCreateModal = () => {
    setForm({ room_number: '', room_type: 'single', floor: 1, capacity: 2, rate: 0, amenities: [] })
    setEditRoom(null)
    setShowModal(true)
  }

  const openEditModal = (room: RoomResponse) => {
    setForm({
      room_number: room.room_number,
      room_type: room.room_type,
      floor: room.floor,
      capacity: room.capacity,
      rate: room.rate,
      amenities: room.amenities || [],
      description: room.description
    })
    setEditRoom(room)
    setShowModal(true)
  }

  const columns: Column<RoomResponse>[] = [
    { key: 'room_number', header: 'Room Number' },
    {
      key: 'room_type',
      header: 'Type',
      render: (value) => {
        const icons = { single: '🛏️', double: '🛏️🛏️', suite: '🛋️', deluxe: '⭐' }
        return `${icons[value as keyof typeof icons]} ${value}`
      }
    },
    { key: 'floor', header: 'Floor' },
    { key: 'capacity', header: 'Capacity' },
    {
      key: 'rate',
      header: 'Rate',
      render: (value) => `$${value}`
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
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Rooms</h1>
        <button className="button" onClick={openCreateModal}>
          + Add Room
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <div>
            {ROOM_STATUS_OPTIONS.map(status => (
              <div key={status} className="checkbox-group">
                <input
                  className="form-checkbox"
                  type="checkbox"
                  checked={(filters.status || []).includes(status)}
                  onChange={() => handleStatusFilter(status)}
                />
                <label className="filter-label">{status}</label>
              </div>
            ))}
          </div>
        </div>
        <div className="filter-group">
          <label className="filter-label">Room Type</label>
          <select
            className="filter-input"
            value={filters.room_type || ''}
            onChange={(e) => setFilters({ ...filters, room_type: e.target.value as any })}
          >
            <option value="">All</option>
            {ROOM_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Floor</label>
          <input
            className="filter-input"
            type="number"
            min="1"
            value={filters.floor || ''}
            onChange={(e) => setFilters({ ...filters, floor: Number(e.target.value) })}
          />
        </div>
      </div>

      <DataTable
        data={rooms}
        columns={columns}
        loading={loading}
        emptyMessage="No rooms found"
      />

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editRoom ? 'Edit Room' : 'Add Room'}</h2>
              <button onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Room Number *</label>
                <input
                  className="form-input"
                  type="text"
                  value={form.room_number}
                  onChange={(e) => setForm({ ...form, room_number: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Room Type *</label>
                <select
                  className="form-input"
                  value={form.room_type}
                  onChange={(e) => setForm({ ...form, room_type: e.target.value as any })}
                  required
                >
                  {ROOM_TYPE_OPTIONS.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Floor *</label>
                <input
                  className="form-input"
                  type="number"
                  min="1"
                  value={form.floor}
                  onChange={(e) => setForm({ ...form, floor: Number(e.target.value) })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Capacity *</label>
                <input
                  className="form-input"
                  type="number"
                  min="1"
                  value={form.capacity}
                  onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Rate *</label>
                <input
                  className="form-input"
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.rate}
                  onChange={(e) => setForm({ ...form, rate: Number(e.target.value) })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Amenities</label>
                <textarea
                  className="form-input form-textarea"
                  value={Array.isArray(form.amenities) ? form.amenities.join(', ') : ''}
                  onChange={(e) => setForm({ 
                    ...form, 
                    amenities: e.target.value.split(',').map(a => a.trim()).filter(a => a) 
                  })}
                  placeholder="WiFi, TV, Air Conditioning (comma separated)"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-input form-textarea"
                  value={form.description || ''}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="button button-secondary" onClick={() => setShowModal(false)}>
                Cancel
              </button>
              <button 
                className="button" 
                onClick={editRoom ? handleEdit : handleCreate}
              >
                {editRoom ? 'Update' : 'Create'}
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
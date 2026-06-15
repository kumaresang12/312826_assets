import { useState, useEffect } from 'react'
import { list_rooms, create_room, update_room, delete_room } from '../api-client'
import type { Room, RoomCreate, RoomUpdate, RoomListParams } from '../types'
import { ROOM_TYPE_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'
export default function RoomsPage() {
  const [rooms, setRooms] = useState<Room[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<RoomListParams>({ page: 1, page_size: 20 })
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<Room | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [form, setForm] = useState<RoomCreate>({ name: '', code: '', building: '', capacity: 30, room_type: 'classroom' })
  const loadData = async () => {
    setLoading(true)
    try {
      const res = await list_rooms(filters)
      setRooms(res.data)
      setTotal(res.meta.total)
      setTotalPages(res.meta.total_pages)
    } catch (e) { setToast((e as Error).message) }
    finally { setLoading(false) }
  }
  useEffect(() => { loadData() }, [filters])
  const handleSubmit = async () => {
    try {
      if (editing) {
        await update_room(editing.id, form as RoomUpdate)
        setToast('Room updated')
      } else {
        await create_room(form)
        setToast('Room created')
      }
      setShowModal(false)
      setEditing(null)
      setForm({ name: '', code: '', building: '', capacity: 30, room_type: 'classroom' })
      loadData()
    } catch (e) { setToast((e as Error).message) }
  }
  const handleEdit = (room: Room) => {
    setEditing(room)
    setForm({ name: room.name, code: room.code, building: room.building, capacity: room.capacity, room_type: room.room_type })
    setShowModal(true)
  }
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this room?')) return
    try { await delete_room(id); setToast('Room deleted'); loadData() }
    catch (e) { setToast((e as Error).message) }
  }
  const columns: Column<Room>[] = [
    { key: 'name', header: 'Name' },
    { key: 'code', header: 'Code' },
    { key: 'building', header: 'Building' },
    { key: 'capacity', header: 'Capacity' },
    { key: 'room_type', header: 'Type' },
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div className="table-actions">
        <button className="btn btn-secondary btn-sm" onClick={() => handleEdit(r)}>Edit</button>
        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(r.id)}>Delete</button>
      </div>
    )}
  ]
  return (
    <div>
      <div className="page-header">
        <div><h2 className="page-title">Rooms</h2><p className="page-subtitle">{total} total rooms</p></div>
        <button className="btn btn-primary" onClick={() => { setEditing(null); setForm({ name: '', code: '', building: '', capacity: 30, room_type: 'classroom' }); setShowModal(true) }}>+ Add Room</button>
      </div>
      <div className="filters-bar">
        <input className="input" placeholder="Search..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value || undefined, page: 1 })} />
      </div>
      <DataTable data={rooms} columns={columns} loading={loading} emptyMessage="No rooms found" />
      {totalPages > 1 && (
        <div className="pagination">
          <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
          <span>Page {filters.page} of {totalPages}</span>
          <button className="btn btn-secondary" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3>{editing ? 'Edit' : 'Add'} Room</h3><button className="btn btn-secondary" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Code *</label>
                <input className="input" value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Building *</label>
                <input className="input" value={form.building} onChange={e => setForm({ ...form, building: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Capacity *</label>
                <input className="input" type="number" value={form.capacity} onChange={e => setForm({ ...form, capacity: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Room Type *</label>
                <select className="input" value={form.room_type} onChange={e => setForm({ ...form, room_type: e.target.value as RoomCreate['room_type'] })}>
                  {ROOM_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editing ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  )
}
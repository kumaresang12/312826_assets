import { useState, useEffect } from 'react'
import { get_doctor_own_availability, create_availability_slot, update_availability_slot, delete_availability_slot } from '../api-client'
import type { AvailabilitySlotListResponse, AvailabilitySlotCreateRequest, AvailabilitySlotUpdateRequest } from '../types'
import { SLOT_TYPE_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function AvailabilitySlotsPage() {
  const [slots, setSlots] = useState<AvailabilitySlotListResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [selectedSlot, setSelectedSlot] = useState<any>(null)
  const [createForm, setCreateForm] = useState<AvailabilitySlotCreateRequest>({
    date: '',
    start_time: '',
    end_time: '',
    slot_type: 'REGULAR'
  })
  const [editForm, setEditForm] = useState<AvailabilitySlotUpdateRequest>({})
  const [toast, setToast] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)

  useEffect(() => {
    loadSlots()
  }, [])

  const loadSlots = async () => {
    setLoading(true)
    try {
      const data = await get_doctor_own_availability({
        start_date: new Date().toISOString().split('T')[0],
        end_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
      })
      setSlots(data)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateSlot = async () => {
    try {
      await create_availability_slot(createForm)
      setCreateModalOpen(false)
      setCreateForm({
        date: '',
        start_time: '',
        end_time: '',
        slot_type: 'REGULAR'
      })
      setToast('Availability slot created successfully')
      loadSlots()
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEditSlot = (slot: any) => {
    setSelectedSlot(slot)
    setEditForm({
      start_time: slot.start_time,
      end_time: slot.end_time,
      is_available: slot.is_available,
      slot_type: slot.slot_type
    })
    setEditModalOpen(true)
  }

  const handleUpdateSlot = async () => {
    if (!selectedSlot) return
    try {
      await update_availability_slot(selectedSlot.id, editForm)
      setEditModalOpen(false)
      setSelectedSlot(null)
      setToast('Availability slot updated successfully')
      loadSlots()
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDeleteSlot = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this availability slot?')) return
    setDeleting(id)
    try {
      await delete_availability_slot(id)
      setToast('Availability slot deleted successfully')
      loadSlots()
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setDeleting(null)
    }
  }

  const columns: Column<any>[] = [
    { key: 'date', header: 'Date', render: (value) => new Date(value).toLocaleDateString() },
    { key: 'start_time', header: 'Start Time' },
    { key: 'end_time', header: 'End Time' },
    { key: 'slot_type', header: 'Type' },
    {
      key: 'is_available',
      header: 'Available',
      render: (value) => (
        <span className={value ? 'status-pill status-confirmed' : 'status-pill status-cancelled'}>
          {value ? 'Yes' : 'No'}
        </span>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            className="btn btn-outline"
            onClick={() => handleEditSlot(row)}
          >
            Edit
          </button>
          <button
            className="btn btn-danger"
            onClick={() => handleDeleteSlot(row.id)}
            disabled={deleting === row.id}
          >
            {deleting === row.id ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      )
    }
  ]

  return (
    <>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Manage Availability</h2>
          <button className="btn btn-primary" onClick={() => setCreateModalOpen(true)}>
            + Add Slot
          </button>
        </div>

        <DataTable
          data={slots?.data || []}
          columns={columns}
          loading={loading}
          emptyMessage="No availability slots found."
        />
      </div>

      {/* Create Slot Modal */}
      {createModalOpen && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Create Availability Slot</h3>
              <button className="close-btn" onClick={() => setCreateModalOpen(false)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label">Date *</label>
              <input
                type="date"
                className="form-input"
                value={createForm.date}
                onChange={(e) => setCreateForm({ ...createForm, date: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Start Time *</label>
              <input
                type="time"
                className="form-input"
                value={createForm.start_time}
                onChange={(e) => setCreateForm({ ...createForm, start_time: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">End Time *</label>
              <input
                type="time"
                className="form-input"
                value={createForm.end_time}
                onChange={(e) => setCreateForm({ ...createForm, end_time: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Slot Type *</label>
              <select
                className="form-input"
                value={createForm.slot_type}
                onChange={(e) => setCreateForm({ ...createForm, slot_type: e.target.value as any })}
                required
              >
                {SLOT_TYPE_OPTIONS.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
            <div className="form-actions">
              <button className="btn btn-outline" onClick={() => setCreateModalOpen(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleCreateSlot}>
                Create Slot
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Slot Modal */}
      {editModalOpen && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit Availability Slot</h3>
              <button className="close-btn" onClick={() => setEditModalOpen(false)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label">Start Time</label>
              <input
                type="time"
                className="form-input"
                value={editForm.start_time || ''}
                onChange={(e) => setEditForm({ ...editForm, start_time: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">End Time</label>
              <input
                type="time"
                className="form-input"
                value={editForm.end_time || ''}
                onChange={(e) => setEditForm({ ...editForm, end_time: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Slot Type</label>
              <select
                className="form-input"
                value={editForm.slot_type || ''}
                onChange={(e) => setEditForm({ ...editForm, slot_type: e.target.value as any })}
              >
                {SLOT_TYPE_OPTIONS.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <input
                  type="checkbox"
                  checked={editForm.is_available ?? true}
                  onChange={(e) => setEditForm({ ...editForm, is_available: e.target.checked })}
                />
                Available
              </label>
            </div>
            <div className="form-actions">
              <button className="btn btn-outline" onClick={() => setEditModalOpen(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleUpdateSlot}>
                Update Slot
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast toast-success">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}
    </>
  )
}
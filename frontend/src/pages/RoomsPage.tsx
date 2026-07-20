import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_property_rooms, create_room, update_room, update_room_status } from '../api-client';
import type { RoomResponse, RoomCreateRequest, RoomUpdateRequest, RoomListParams } from '../types';
import { ROOM_STATUS_OPTIONS, ROOM_TYPE_OPTIONS, AMENITY_OPTIONS } from '../types';

const DEMO_PROPERTY_ID = '123e4567-e89b-12d3-a456-426614174000';

export default function RoomsPage() {
  const [rooms, setRooms] = useState<RoomResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<RoomListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingRoom, setEditingRoom] = useState<RoomResponse | null>(null);
  const [createForm, setCreateForm] = useState<RoomCreateRequest>({
    number: '',
    room_type: 'private',
    capacity: 1,
    base_price: 0,
    amenities: [],
    description: ''
  });
  const [editForm, setEditForm] = useState<RoomUpdateRequest>({});
  const [toast, setToast] = useState<string | null>(null);
  const [updating, setUpdating] = useState<string | null>(null);

  useEffect(() => {
    loadRooms();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadRooms = async () => {
    try {
      setLoading(true);
      const response = await get_property_rooms(DEMO_PROPERTY_ID, filters);
      setRooms(response.rooms);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newRoom = await create_room(DEMO_PROPERTY_ID, createForm);
      setRooms(prev => [...prev, newRoom]);
      setShowCreateModal(false);
      setCreateForm({
        number: '',
        room_type: 'private',
        capacity: 1,
        base_price: 0,
        amenities: [],
        description: ''
      });
      setToast('Room created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRoom) return;
    try {
      const updatedRoom = await update_room(editingRoom.id, editForm);
      setRooms(prev => prev.map(room => room.id === editingRoom.id ? updatedRoom : room));
      setShowEditModal(false);
      setEditingRoom(null);
      setEditForm({});
      setToast('Room updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleStatusChange = async (roomId: string, newStatus: string) => {
    try {
      setUpdating(roomId);
      const updatedRoom = await update_room_status(roomId, newStatus);
      setRooms(prev => prev.map(room => room.id === roomId ? updatedRoom : room));
      setToast('Room status updated');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setUpdating(null);
    }
  };

  const openEditModal = (room: RoomResponse) => {
    setEditingRoom(room);
    setEditForm({
      number: room.number,
      room_type: room.room_type,
      capacity: room.capacity,
      base_price: room.base_price,
      amenities: room.amenities,
      description: room.description
    });
    setShowEditModal(true);
  };

  const columns: Column<RoomResponse>[] = [
    { key: 'number', header: 'Room Number' },
    { 
      key: 'room_type', 
      header: 'Type',
      render: (value) => <span className="status-pill">{String(value)}</span>
    },
    { key: 'capacity', header: 'Capacity' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value, row) => (
        <select 
          className={`status-pill status-${value}`}
          value={String(value)}
          onChange={(e) => handleStatusChange(row.id, e.target.value)}
          disabled={updating === row.id}
        >
          {ROOM_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    { 
      key: 'base_price', 
      header: 'Price',
      render: (value) => `$${Number(value).toFixed(2)}`
    },
    { 
      key: 'amenities', 
      header: 'Amenities',
      render: (value) => Array.isArray(value) ? value.length : 0
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button 
            className="btn btn-sm btn-secondary"
            onClick={() => openEditModal(row)}
          >
            Edit
          </button>
        </div>
      )
    }
  ];

  if (loading) return <div className="loading">Loading rooms...</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Rooms</h1>
        <button 
          className="btn btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + Add Room
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="filters">
        <div className="filter-group">
          <label>Status</label>
          <select 
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as any || undefined }))}
          >
            <option value="">All</option>
            {ROOM_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label>Room Type</label>
          <select 
            className="select"
            value={filters.room_type || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, room_type: e.target.value as any || undefined }))}
          >
            <option value="">All</option>
            {ROOM_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
      </div>

      <DataTable data={rooms} columns={columns} />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Room</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="form-group">
                <label>Room Number *</label>
                <input 
                  type="text"
                  className="input"
                  value={createForm.number}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, number: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label>Room Type *</label>
                <select 
                  className="select"
                  value={createForm.room_type}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, room_type: e.target.value as any }))}
                  required
                >
                  {ROOM_TYPE_OPTIONS.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Capacity *</label>
                <input 
                  type="number"
                  className="input"
                  min="1"
                  max="20"
                  value={createForm.capacity}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, capacity: Number(e.target.value) }))}
                  required
                />
              </div>
              <div className="form-group">
                <label>Base Price *</label>
                <input 
                  type="number"
                  className="input"
                  min="0.01"
                  step="0.01"
                  value={createForm.base_price}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, base_price: Number(e.target.value) }))}
                  required
                />
              </div>
              <div className="form-group">
                <label>Amenities</label>
                <div className="checkbox-group">
                  {AMENITY_OPTIONS.map(amenity => (
                    <div key={amenity} className="checkbox-item">
                      <input 
                        type="checkbox"
                        checked={createForm.amenities?.includes(amenity) || false}
                        onChange={(e) => {
                          const amenities = createForm.amenities || [];
                          if (e.target.checked) {
                            setCreateForm(prev => ({ ...prev, amenities: [...amenities, amenity] }));
                          } else {
                            setCreateForm(prev => ({ ...prev, amenities: amenities.filter(a => a !== amenity) }));
                          }
                        }}
                      />
                      <label>{amenity}</label>
                    </div>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea 
                  className="textarea"
                  value={createForm.description}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Room
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingRoom && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Room</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label>Room Number</label>
                <input 
                  type="text"
                  className="input"
                  value={editForm.number || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, number: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label>Room Type</label>
                <select 
                  className="select"
                  value={editForm.room_type || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, room_type: e.target.value as any }))}
                >
                  {ROOM_TYPE_OPTIONS.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Capacity</label>
                <input 
                  type="number"
                  className="input"
                  min="1"
                  max="20"
                  value={editForm.capacity || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, capacity: Number(e.target.value) }))}
                />
              </div>
              <div className="form-group">
                <label>Base Price</label>
                <input 
                  type="number"
                  className="input"
                  min="0.01"
                  step="0.01"
                  value={editForm.base_price || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, base_price: Number(e.target.value) }))}
                />
              </div>
              <div className="form-group">
                <label>Amenities</label>
                <div className="checkbox-group">
                  {AMENITY_OPTIONS.map(amenity => (
                    <div key={amenity} className="checkbox-item">
                      <input 
                        type="checkbox"
                        checked={editForm.amenities?.includes(amenity) || false}
                        onChange={(e) => {
                          const amenities = editForm.amenities || [];
                          if (e.target.checked) {
                            setEditForm(prev => ({ ...prev, amenities: [...amenities, amenity] }));
                          } else {
                            setEditForm(prev => ({ ...prev, amenities: amenities.filter(a => a !== amenity) }));
                          }
                        }}
                      />
                      <label>{amenity}</label>
                    </div>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea 
                  className="textarea"
                  value={editForm.description || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Room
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
  );
}
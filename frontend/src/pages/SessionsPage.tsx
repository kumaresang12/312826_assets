import { useState, useEffect } from 'react'
import type { SessionResponse, SessionListParams, CreateSessionRequest, UpdateSessionRequest, ClassResponse } from '../types'
import { get_sessions, create_session, update_session, start_session, end_session, get_classes, get_session_qr_code } from '../api-client'
import { SESSION_STATUS_OPTIONS } from '../types'
import DataTable, { type Column } from '../components/DataTable'

export default function SessionsPage() {
  const [sessions, setSessions] = useState<SessionResponse[]>([])
  const [classes, setClasses] = useState<ClassResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<SessionListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showQRModal, setShowQRModal] = useState(false)
  const [qrCode, setQrCode] = useState<string>('')
  const [editingSession, setEditingSession] = useState<SessionResponse | null>(null)
  const [createForm, setCreateForm] = useState<CreateSessionRequest>({
    class_id: '',
    session_date: '',
    start_time: '',
    end_time: ''
  })
  const [editForm, setEditForm] = useState<UpdateSessionRequest | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  const loadSessions = async (params: SessionListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_sessions(params)
      setSessions(response.data)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadClasses = async () => {
    try {
      const response = await get_classes()
      setClasses(response.data)
    } catch (error) {
      console.error('Failed to load classes:', error)
    }
  }

  useEffect(() => {
    loadSessions(filters)
  }, [filters])

  useEffect(() => {
    loadClasses()
  }, [])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newSession = await create_session(createForm)
      setSessions([...sessions, newSession])
      setShowCreateModal(false)
      setCreateForm({
        class_id: '',
        session_date: '',
        start_time: '',
        end_time: ''
      })
      setToast('Session created successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingSession || !editForm) return
    try {
      const updatedSession = await update_session(editingSession.id, editForm)
      setSessions(sessions.map(s => s.id === updatedSession.id ? updatedSession : s))
      setShowEditModal(false)
      setEditingSession(null)
      setEditForm(null)
      setToast('Session updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleEdit = (session: SessionResponse) => {
    setEditingSession(session)
    setEditForm({
      session_date: session.session_date,
      start_time: session.start_time,
      end_time: session.end_time,
      location: session.location || '',
      latitude: session.latitude || undefined,
      longitude: session.longitude || undefined,
      geo_fence_radius: session.geo_fence_radius
    })
    setShowEditModal(true)
  }

  const handleStartSession = async (session: SessionResponse) => {
    setActionLoading(session.id)
    try {
      const updatedSession = await start_session(session.id)
      setSessions(sessions.map(s => s.id === updatedSession.id ? updatedSession : s))
      setToast('Session started successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setActionLoading(null)
    }
  }

  const handleEndSession = async (session: SessionResponse) => {
    setActionLoading(session.id)
    try {
      const updatedSession = await end_session(session.id)
      setSessions(sessions.map(s => s.id === updatedSession.id ? updatedSession : s))
      setToast('Session ended successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setActionLoading(null)
    }
  }

  const handleShowQR = async (session: SessionResponse) => {
    try {
      const response = await get_session_qr_code(session.id)
      setQrCode(response.qr_code)
      setShowQRModal(true)
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'active': return 'badge-green'
      case 'completed': return 'badge-blue'
      case 'cancelled': return 'badge-red'
      default: return 'badge-gray'
    }
  }

  const columns: Column<SessionResponse>[] = [
    { 
      key: 'class_id', 
      header: 'Class',
      render: (value) => {
        const classItem = classes.find(c => c.id === value)
        return classItem ? classItem.name : 'Unknown'
      }
    },
    { key: 'session_date', header: 'Date' },
    { key: 'start_time', header: 'Start Time' },
    { key: 'end_time', header: 'End Time' },
    { key: 'location', header: 'Location', render: (value) => String(value || '-') },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => <span className={`badge ${getStatusBadgeClass(String(value))}`}>{String(value)}</span>
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          {row.status === 'scheduled' && (
            <button 
              className="btn btn-sm btn-success" 
              onClick={() => handleStartSession(row)}
              disabled={actionLoading === row.id}
            >
              {actionLoading === row.id ? 'Starting...' : 'Start'}
            </button>
          )}
          {row.status === 'active' && (
            <>
              <button 
                className="btn btn-sm btn-secondary" 
                onClick={() => handleShowQR(row)}
              >
                QR
              </button>
              <button 
                className="btn btn-sm btn-warning" 
                onClick={() => handleEndSession(row)}
                disabled={actionLoading === row.id}
              >
                {actionLoading === row.id ? 'Ending...' : 'End'}
              </button>
            </>
          )}
          <button className="btn btn-sm btn-secondary" onClick={() => handleEdit(row)}>
            Edit
          </button>
        </div>
      )
    }
  ]

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Sessions</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Session
        </button>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Class</label>
          <select 
            className="form-select"
            value={filters.class_id || ''}
            onChange={(e) => setFilters({...filters, class_id: e.target.value || undefined})}
          >
            <option value="">All Classes</option>
            {classes.map(classItem => (
              <option key={classItem.id} value={classItem.id}>{classItem.name}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Status</label>
          <select 
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters({...filters, status: e.target.value as any || undefined})}
          >
            <option value="">All Status</option>
            {SESSION_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Date From</label>
          <input 
            type="date" 
            className="form-input"
            value={filters.date_from || ''}
            onChange={(e) => setFilters({...filters, date_from: e.target.value || undefined})}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Date To</label>
          <input 
            type="date" 
            className="form-input"
            value={filters.date_to || ''}
            onChange={(e) => setFilters({...filters, date_to: e.target.value || undefined})}
          />
        </div>
      </div>

      <DataTable 
        data={sessions} 
        columns={columns} 
        loading={loading}
        emptyMessage="No sessions found"
      />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Create Session</h2>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-grid form-grid-2">
                  <div className="form-group">
                    <label className="form-label">Class *</label>
                    <select 
                      className="form-select"
                      value={createForm.class_id}
                      onChange={(e) => setCreateForm({...createForm, class_id: e.target.value})}
                      required
                    >
                      <option value="">Select Class</option>
                      {classes.map(classItem => (
                        <option key={classItem.id} value={classItem.id}>{classItem.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Session Date *</label>
                    <input 
                      type="date" 
                      className="form-input"
                      value={createForm.session_date}
                      onChange={(e) => setCreateForm({...createForm, session_date: e.target.value})}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Start Time *</label>
                    <input 
                      type="time" 
                      className="form-input"
                      value={createForm.start_time}
                      onChange={(e) => setCreateForm({...createForm, start_time: e.target.value})}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">End Time *</label>
                    <input 
                      type="time" 
                      className="form-input"
                      value={createForm.end_time}
                      onChange={(e) => setCreateForm({...createForm, end_time: e.target.value})}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Location</label>
                    <input 
                      type="text" 
                      className="form-input"
                      value={createForm.location || ''}
                      onChange={(e) => setCreateForm({...createForm, location: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Geo Fence Radius (m)</label>
                    <input 
                      type="number" 
                      className="form-input"
                      value={createForm.geo_fence_radius || 50}
                      onChange={(e) => setCreateForm({...createForm, geo_fence_radius: Number(e.target.value)})}
                      min="10"
                      max="500"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Latitude</label>
                    <input 
                      type="number" 
                      className="form-input"
                      value={createForm.latitude || ''}
                      onChange={(e) => setCreateForm({...createForm, latitude: e.target.value ? Number(e.target.value) : undefined})}
                      step="any"
                      min="-90"
                      max="90"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Longitude</label>
                    <input 
                      type="number" 
                      className="form-input"
                      value={createForm.longitude || ''}
                      onChange={(e) => setCreateForm({...createForm, longitude: e.target.value ? Number(e.target.value) : undefined})}
                      step="any"
                      min="-180"
                      max="180"
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Session
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit Session</h2>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-grid form-grid-2">
                  <div className="form-group">
                    <label className="form-label">Session Date</label>
                    <input 
                      type="date" 
                      className="form-input"
                      value={editForm.session_date || ''}
                      onChange={(e) => setEditForm({...editForm, session_date: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Start Time</label>
                    <input 
                      type="time" 
                      className="form-input"
                      value={editForm.start_time || ''}
                      onChange={(e) => setEditForm({...editForm, start_time: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">End Time</label>
                    <input 
                      type="time" 
                      className="form-input"
                      value={editForm.end_time || ''}
                      onChange={(e) => setEditForm({...editForm, end_time: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Location</label>
                    <input 
                      type="text" 
                      className="form-input"
                      value={editForm.location || ''}
                      onChange={(e) => setEditForm({...editForm, location: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Geo Fence Radius (m)</label>
                    <input 
                      type="number" 
                      className="form-input"
                      value={editForm.geo_fence_radius || ''}
                      onChange={(e) => setEditForm({...editForm, geo_fence_radius: e.target.value ? Number(e.target.value) : undefined})}
                      min="10"
                      max="500"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Latitude</label>
                    <input 
                      type="number" 
                      className="form-input"
                      value={editForm.latitude || ''}
                      onChange={(e) => setEditForm({...editForm, latitude: e.target.value ? Number(e.target.value) : undefined})}
                      step="any"
                      min="-90"
                      max="90"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Longitude</label>
                    <input 
                      type="number" 
                      className="form-input"
                      value={editForm.longitude || ''}
                      onChange={(e) => setEditForm({...editForm, longitude: e.target.value ? Number(e.target.value) : undefined})}
                      step="any"
                      min="-180"
                      max="180"
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Session
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showQRModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">QR Code</h2>
            </div>
            <div className="modal-body" style={{ textAlign: 'center' }}>
              <div style={{ padding: '2rem', background: 'white', display: 'inline-block', borderRadius: '8px' }}>
                <div style={{ fontSize: '2rem', fontFamily: 'monospace', wordBreak: 'break-all' }}>
                  {qrCode}
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowQRModal(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('success') ? '' : 'toast-error'}`}>
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '0.5rem', background: 'none', border: 'none', color: 'inherit' }}>×</button>
        </div>
      )}
    </>
  )
}
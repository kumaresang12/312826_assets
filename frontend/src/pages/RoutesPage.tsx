import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import DataTable from '../components/DataTable'
import { get_routes, create_route, update_route, delete_route } from '../api-client'
import type { RouteResponse, RouteCreateRequest, RouteUpdateRequest, RouteListParams } from '../types'
import { ROUTE_TYPE_OPTIONS, ROUTE_STATUS_OPTIONS } from '../types'

export default function RoutesPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [routes, setRoutes] = useState<RouteResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<RouteListParams>({})
  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [editingRoute, setEditingRoute] = useState<RouteResponse | null>(null)
  const [createForm, setCreateForm] = useState<RouteCreateRequest>({
    name: '',
    route_type: 'fixed',
    origin: '',
    destination: '',
    status: 'active'
  })
  const [editForm, setEditForm] = useState<RouteUpdateRequest>({})
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const initialFilters: RouteListParams = {}
    const status = params.get('status')
    if (status && ROUTE_STATUS_OPTIONS.includes(status as any)) {
      initialFilters.status = status as any
    }
    setFilters(initialFilters)
  }, [location.search])

  useEffect(() => {
    const loadRoutes = async () => {
      try {
        setLoading(true)
        const data = await get_routes(filters)
        setRoutes(data.data)
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setLoading(false)
      }
    }

    loadRoutes()
  }, [filters])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newRoute = await create_route(createForm)
      setRoutes([...routes, newRoute])
      setCreateModalOpen(false)
      setCreateForm({
        name: '',
        route_type: 'fixed',
        origin: '',
        destination: '',
        status: 'active'
      })
      setToast('Route created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEdit = (route: RouteResponse) => {
    setEditingRoute(route)
    setEditForm({
      name: route.name,
      route_type: route.route_type,
      origin: route.origin,
      destination: route.destination,
      description: route.description || undefined,
      distance_km: route.distance_km || undefined,
      estimated_duration_minutes: route.estimated_duration_minutes || undefined,
      status: route.status
    })
    setEditModalOpen(true)
  }

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingRoute) return
    try {
      const updated = await update_route(editingRoute.id, editForm)
      setRoutes(routes.map(r => r.id === updated.id ? updated : r))
      setEditModalOpen(false)
      setEditingRoute(null)
      setToast('Route updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDelete = async (route: RouteResponse) => {
    if (!window.confirm('Are you sure you want to delete this route?')) return
    try {
      await delete_route(route.id)
      setRoutes(routes.filter(r => r.id !== route.id))
      setToast('Route deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleStatusUpdate = async (route: RouteResponse, status: string) => {
    try {
      const updated = await update_route(route.id, { status: status as any })
      setRoutes(routes.map(r => r.id === updated.id ? updated : r))
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const columns = [
    { key: 'name' as keyof RouteResponse, header: 'Name' },
    { key: 'route_type' as keyof RouteResponse, header: 'Type' },
    { key: 'origin' as keyof RouteResponse, header: 'Origin' },
    { key: 'destination' as keyof RouteResponse, header: 'Destination' },
    {
      key: 'distance_km' as keyof RouteResponse,
      header: 'Distance (km)',
      render: (value: any) => value || 'N/A'
    },
    {
      key: 'estimated_duration_minutes' as keyof RouteResponse,
      header: 'Duration (min)',
      render: (value: any) => value || 'N/A'
    },
    {
      key: 'status' as keyof RouteResponse,
      header: 'Status',
      render: (value: any, row: RouteResponse) => (
        <select
          className={`pill pill-${value}`}
          value={value}
          onChange={e => handleStatusUpdate(row, e.target.value)}
        >
          {ROUTE_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    {
      key: 'id' as keyof RouteResponse,
      header: 'Actions',
      render: (_value: any, row: RouteResponse) => (
        <div className="table-actions">
          <button className="btn btn-secondary btn-icon" onClick={() => navigate(`/routes/${row.id}`)}>
            👁
          </button>
          <button className="btn btn-secondary btn-icon" onClick={() => handleEdit(row)}>
            ✏️
          </button>
          <button className="btn btn-danger btn-icon" onClick={() => handleDelete(row)}>
            🗑
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Routes</h3>
          <button className="btn btn-primary" onClick={() => setCreateModalOpen(true)}>
            + Add Route
          </button>
        </div>
        
        <div className="card-content">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Route Type</label>
              <select
                className="select"
                value={filters.route_type || ''}
                onChange={e => setFilters({ ...filters, route_type: e.target.value as any || undefined })}
              >
                <option value="">All types</option>
                {ROUTE_TYPE_OPTIONS.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select
                className="select"
                value={filters.status || ''}
                onChange={e => setFilters({ ...filters, status: e.target.value as any || undefined })}
              >
                <option value="">All statuses</option>
                {ROUTE_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
          </div>

          {error && <div className="error">{error}</div>}
          
          <DataTable
            data={routes}
            columns={columns}
            loading={loading}
            emptyMessage="No routes found"
          />
        </div>
      </div>

      {createModalOpen && (
        <div className="modal-overlay" onClick={() => setCreateModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Route</h3>
              <button className="btn btn-secondary" onClick={() => setCreateModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.name}
                    onChange={e => setCreateForm({ ...createForm, name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Route Type *</label>
                  <select
                    className="form-select"
                    value={createForm.route_type}
                    onChange={e => setCreateForm({ ...createForm, route_type: e.target.value as any })}
                    required
                  >
                    {ROUTE_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Origin *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.origin}
                    onChange={e => setCreateForm({ ...createForm, origin: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Destination *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.destination}
                    onChange={e => setCreateForm({ ...createForm, destination: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={createForm.description || ''}
                    onChange={e => setCreateForm({ ...createForm, description: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Distance (km)</label>
                  <input
                    type="number"
                    step="0.1"
                    className="form-input"
                    value={createForm.distance_km || ''}
                    onChange={e => setCreateForm({ ...createForm, distance_km: e.target.value ? Number(e.target.value) : undefined })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Duration (minutes)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={createForm.estimated_duration_minutes || ''}
                    onChange={e => setCreateForm({ ...createForm, estimated_duration_minutes: e.target.value ? Number(e.target.value) : undefined })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={createForm.status}
                    onChange={e => setCreateForm({ ...createForm, status: e.target.value as any })}
                  >
                    {ROUTE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setCreateModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Route
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editModalOpen && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Route</h3>
              <button className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleUpdate}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.name || ''}
                    onChange={e => setEditForm({ ...editForm, name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Route Type *</label>
                  <select
                    className="form-select"
                    value={editForm.route_type || ''}
                    onChange={e => setEditForm({ ...editForm, route_type: e.target.value as any })}
                    required
                  >
                    <option value="">Select type</option>
                    {ROUTE_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Origin *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.origin || ''}
                    onChange={e => setEditForm({ ...editForm, origin: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Destination *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.destination || ''}
                    onChange={e => setEditForm({ ...editForm, destination: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.description || ''}
                    onChange={e => setEditForm({ ...editForm, description: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Distance (km)</label>
                  <input
                    type="number"
                    step="0.1"
                    className="form-input"
                    value={editForm.distance_km || ''}
                    onChange={e => setEditForm({ ...editForm, distance_km: e.target.value ? Number(e.target.value) : undefined })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Duration (minutes)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={editForm.estimated_duration_minutes || ''}
                    onChange={e => setEditForm({ ...editForm, estimated_duration_minutes: e.target.value ? Number(e.target.value) : undefined })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={editForm.status || ''}
                    onChange={e => setEditForm({ ...editForm, status: e.target.value as any })}
                  >
                    {ROUTE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Route
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem', background: 'none', border: 'none' }}>×</button>
        </div>
      )}
    </div>
  )
}
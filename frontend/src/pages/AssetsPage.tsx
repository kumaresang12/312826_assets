import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_assets, create_asset, update_asset, allocate_asset, get_candidates } from '../api-client'
import type { AssetResponse, AssetCreate, AssetUpdate, AssetListParams, CandidateResponse } from '../types'
import { ASSET_TYPE_OPTIONS, ASSET_STATUS_OPTIONS } from '../types'

export default function AssetsPage() {
  const [assets, setAssets] = useState<AssetResponse[]>([])
  const [candidates, setCandidates] = useState<CandidateResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<AssetListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showAllocateModal, setShowAllocateModal] = useState(false)
  const [editingAsset, setEditingAsset] = useState<AssetResponse | null>(null)
  const [allocatingAsset, setAllocatingAsset] = useState<AssetResponse | null>(null)
  const [createForm, setCreateForm] = useState<AssetCreate>({
    name: '',
    asset_type: 'hardware',
    serial_number: ''
  })
  const [editForm, setEditForm] = useState<AssetUpdate>({})
  const [allocateForm, setAllocateForm] = useState({
    candidate_id: '',
    notes: ''
  })
  const [toast, setToast] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const loadAssets = async (params: AssetListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_assets(params)
      setAssets(response.items)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadCandidates = async () => {
    try {
      const response = await get_candidates()
      setCandidates(response.items)
    } catch (error) {
      console.error('Failed to load candidates:', error)
    }
  }

  useEffect(() => {
    loadAssets(filters)
  }, [filters])

  useEffect(() => {
    loadCandidates()
  }, [])

  const handleFilterChange = (key: keyof AssetListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === '' ? undefined : value
    }))
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const newAsset = await create_asset(createForm)
      setAssets(prev => [newAsset, ...prev])
      setShowCreateModal(false)
      setCreateForm({
        name: '',
        asset_type: 'hardware',
        serial_number: ''
      })
      setToast('Asset created successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingAsset) return
    setSubmitting(true)
    try {
      const updatedAsset = await update_asset(editingAsset.id, editForm)
      setAssets(prev => prev.map(a => a.id === updatedAsset.id ? updatedAsset : a))
      setShowEditModal(false)
      setEditingAsset(null)
      setEditForm({})
      setToast('Asset updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleAllocateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!allocatingAsset) return
    setSubmitting(true)
    try {
      const updatedAsset = await allocate_asset(allocatingAsset.id, allocateForm)
      setAssets(prev => prev.map(a => a.id === updatedAsset.id ? updatedAsset : a))
      setShowAllocateModal(false)
      setAllocatingAsset(null)
      setAllocateForm({ candidate_id: '', notes: '' })
      setToast('Asset allocated successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = (asset: AssetResponse) => {
    setEditingAsset(asset)
    setEditForm({
      name: asset.name || undefined,
      model: asset.model || undefined,
      manufacturer: asset.manufacturer || undefined,
      purchase_date: asset.purchase_date || undefined,
      purchase_cost: asset.purchase_cost || undefined,
      location: asset.location || undefined,
      status: asset.status || undefined
    })
    setShowEditModal(true)
  }

  const handleAllocate = (asset: AssetResponse) => {
    setAllocatingAsset(asset)
    setAllocateForm({ candidate_id: '', notes: '' })
    setShowAllocateModal(true)
  }

  const getCandidateName = (candidateId: string | null) => {
    if (!candidateId) return 'Unassigned'
    const candidate = candidates.find(c => c.id === candidateId)
    return candidate ? `${candidate.first_name} ${candidate.last_name}` : 'Unknown'
  }

  const columns: Column<AssetResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'asset_type',
      header: 'Type',
      render: (value) => (value as string).replace('_', ' ')
    },
    { key: 'serial_number', header: 'Serial Number' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {value as string}
        </span>
      )
    },
    {
      key: 'assigned_to',
      header: 'Assigned To',
      render: (value) => getCandidateName(value as string | null)
    },
    { key: 'location', header: 'Location' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button onClick={() => handleEdit(row)} className="btn btn-sm btn-secondary">
            Edit
          </button>
          {row.status === 'available' && (
            <button onClick={() => handleAllocate(row)} className="btn btn-sm btn-primary">
              Allocate
            </button>
          )}
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Assets</h1>
        <p className="page-description">Asset inventory and allocation management</p>
      </div>

      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Type</label>
            <select
              className="select"
              value={filters.asset_type || ''}
              onChange={(e) => handleFilterChange('asset_type', e.target.value)}
            >
              <option value="">All types</option>
              {ASSET_TYPE_OPTIONS.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select
              className="select"
              value={filters.status || ''}
              onChange={(e) => handleFilterChange('status', e.target.value)}
            >
              <option value="">All statuses</option>
              {ASSET_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Assigned To</label>
            <select
              className="select"
              value={filters.assigned_to || ''}
              onChange={(e) => handleFilterChange('assigned_to', e.target.value)}
            >
              <option value="">All assignments</option>
              {candidates.map(candidate => (
                <option key={candidate.id} value={candidate.id}>
                  {candidate.first_name} {candidate.last_name}
                </option>
              ))}
            </select>
          </div>
          <button onClick={() => setShowCreateModal(true)} className="btn btn-primary">
            + New Asset
          </button>
          <button onClick={() => loadAssets(filters)} className="btn btn-secondary">
            Refresh
          </button>
        </div>
        <DataTable data={assets} columns={columns} loading={loading} />
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create New Asset</h2>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name <span className="form-required">*</span></label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.name}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Asset Type <span className="form-required">*</span></label>
                  <select
                    className="form-select"
                    value={createForm.asset_type}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, asset_type: e.target.value as any }))}
                  >
                    {ASSET_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Serial Number <span className="form-required">*</span></label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.serial_number}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, serial_number: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Model</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.model || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, model: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Manufacturer</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.manufacturer || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, manufacturer: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Purchase Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={createForm.purchase_date || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, purchase_date: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Purchase Cost</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-input"
                    value={createForm.purchase_cost || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, purchase_cost: Number(e.target.value) }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Location</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.location || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, location: e.target.value }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="btn btn-primary">
                  {submitting ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingAsset && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Asset</h2>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.name || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Model</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.model || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, model: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Manufacturer</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.manufacturer || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, manufacturer: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Purchase Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={editForm.purchase_date || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, purchase_date: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Purchase Cost</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-input"
                    value={editForm.purchase_cost || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, purchase_cost: Number(e.target.value) }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Location</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.location || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, location: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, status: e.target.value as any }))}
                  >
                    {ASSET_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowEditModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="btn btn-primary">
                  {submitting ? 'Updating...' : 'Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAllocateModal && allocatingAsset && (
        <div className="modal-overlay" onClick={() => setShowAllocateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Allocate Asset</h2>
            </div>
            <form onSubmit={handleAllocateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Asset</label>
                  <p>{allocatingAsset.name} ({allocatingAsset.serial_number})</p>
                </div>
                <div className="form-group">
                  <label className="form-label">Candidate <span className="form-required">*</span></label>
                  <select
                    className="form-select"
                    value={allocateForm.candidate_id}
                    onChange={(e) => setAllocateForm(prev => ({ ...prev, candidate_id: e.target.value }))}
                    required
                  >
                    <option value="">Select candidate...</option>
                    {candidates.map(candidate => (
                      <option key={candidate.id} value={candidate.id}>
                        {candidate.first_name} {candidate.last_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    value={allocateForm.notes}
                    onChange={(e) => setAllocateForm(prev => ({ ...prev, notes: e.target.value }))}
                    placeholder="Add allocation notes..."
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowAllocateModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={submitting || !allocateForm.candidate_id} className="btn btn-primary">
                  {submitting ? 'Allocating...' : 'Allocate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'toast-success' : 'toast-error'}`}>
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem', background: 'none', border: 'none' }}>×</button>
        </div>
      )}
    </div>
  )
}
import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_reset_requests, create_reset_request, update_reset_request } from '../api-client'
import type { 
  ResetRequestResponse, 
  ResetRequestListParams, 
  ResetRequestCreate,
  ResetRequestUpdate
} from '../types'
import { RESET_REQUEST_STATUS_OPTIONS, RISK_LEVEL_OPTIONS } from '../types'

function ResetRequestsPage() {
  const [requests, setRequests] = useState<ResetRequestResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [filters, setFilters] = useState<ResetRequestListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingRequest, setEditingRequest] = useState<ResetRequestResponse | null>(null)
  const [createForm, setCreateForm] = useState<ResetRequestCreate>({
    user_email: '',
    user_id: '',
    ip_address: '',
    user_agent: '',
    location: ''
  })
  const [editForm, setEditForm] = useState<ResetRequestUpdate>({})
  const [toast, setToast] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [updating, setUpdating] = useState(false)

  const loadData = async (currentFilters: ResetRequestListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_reset_requests({ ...currentFilters, page })
      setRequests(response.items)
      setTotal(response.total)
      setTotalPages(response.total_pages)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData(filters)
  }, [filters, page])

  const handleFilterChange = (key: keyof ResetRequestListParams, value: string) => {
    const newFilters = {
      ...filters,
      [key]: value === '' || value === 'all' ? undefined : value
    }
    setFilters(newFilters)
    setPage(1)
  }

  const handleCreate = async () => {
    try {
      setCreating(true)
      const newRequest = await create_reset_request(createForm)
      setRequests([newRequest, ...requests])
      setShowCreateModal(false)
      setCreateForm({
        user_email: '',
        user_id: '',
        ip_address: '',
        user_agent: '',
        location: ''
      })
      setToast('Reset request created successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setCreating(false)
    }
  }

  const handleEdit = (request: ResetRequestResponse) => {
    setEditingRequest(request)
    setEditForm({
      status: request.status,
      verification_step: request.verification_step,
      failure_reason: request.failure_reason || '',
      completed_at: request.completed_at || ''
    })
    setShowEditModal(true)
  }

  const handleUpdate = async () => {
    if (!editingRequest) return
    try {
      setUpdating(true)
      const updatedRequest = await update_reset_request(editingRequest.id, editForm)
      setRequests(requests.map(r => r.id === updatedRequest.id ? updatedRequest : r))
      setShowEditModal(false)
      setEditingRequest(null)
      setToast('Reset request updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setUpdating(false)
    }
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString() + ' ' + new Date(dateStr).toLocaleTimeString()
  }

  const getStatusBadge = (status: string) => {
    return <span className={`badge badge-${status.replace('_', '-')}`}>{status}</span>
  }

  const getRiskLevelBadge = (level: string) => {
    return <span className={`badge badge-${level}`}>{level}</span>
  }

  const columns: Column<ResetRequestResponse>[] = [
    { key: 'request_number', header: 'Request #' },
    { key: 'user_email', header: 'User Email' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => getStatusBadge(String(value))
    },
    { 
      key: 'risk_level', 
      header: 'Risk Level',
      render: (value) => getRiskLevelBadge(String(value))
    },
    { key: 'verification_step', header: 'Step' },
    { 
      key: 'created_at', 
      header: 'Created',
      render: (value) => formatDate(String(value))
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button 
            className="icon-btn" 
            onClick={() => handleEdit(row)}
            title="Edit"
          >
            ✏️
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Reset Requests</h1>
        <button 
          className="btn"
          onClick={() => setShowCreateModal(true)}
        >
          + New Reset Request
        </button>
      </div>

      <div className="filters">
        <div className="filters-grid">
          <div className="form-group">
            <label className="form-label">Status</label>
            <select 
              className="form-select"
              value={filters.status || 'all'}
              onChange={(e) => handleFilterChange('status', e.target.value)}
            >
              <option value="all">All Statuses</option>
              {RESET_REQUEST_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Risk Level</label>
            <select 
              className="form-select"
              value={filters.risk_level || 'all'}
              onChange={(e) => handleFilterChange('risk_level', e.target.value)}
            >
              <option value="all">All Risk Levels</option>
              {RISK_LEVEL_OPTIONS.map(level => (
                <option key={level} value={level}>{level}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">User Email</label>
            <input 
              type="email"
              className="form-input"
              placeholder="Search by email..."
              value={filters.user_email || ''}
              onChange={(e) => handleFilterChange('user_email', e.target.value)}
            />
          </div>
          <div className="form-group">
            <button 
              className="btn-secondary"
              onClick={() => loadData(filters)}
            >
              🔄 Refresh
            </button>
          </div>
        </div>
      </div>

      <DataTable 
        data={requests}
        columns={columns}
        loading={loading}
        emptyMessage="No reset requests found"
      />

      {totalPages > 1 && (
        <div className="pagination">
          <div className="pagination-info">
            Showing {requests.length} of {total} results
          </div>
          <div className="pagination-controls">
            <button 
              className="btn-secondary btn-sm"
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </button>
            <span>Page {page} of {totalPages}</span>
            <button 
              className="btn-secondary btn-sm"
              disabled={page === totalPages}
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>
          </div>
        </div>
      )}

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Create Reset Request</h2>
              <button 
                className="modal-close"
                onClick={() => setShowCreateModal(false)}
              >
                ×
              </button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">User Email *</label>
                  <input 
                    type="email"
                    className="form-input"
                    value={createForm.user_email}
                    onChange={(e) => setCreateForm({...createForm, user_email: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">User ID</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={createForm.user_id || ''}
                    onChange={(e) => setCreateForm({...createForm, user_id: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">IP Address</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={createForm.ip_address || ''}
                    onChange={(e) => setCreateForm({...createForm, ip_address: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">User Agent</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={createForm.user_agent || ''}
                    onChange={(e) => setCreateForm({...createForm, user_agent: e.target.value})}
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
              </div>
            </div>
            <div className="modal-footer">
              <button 
                className="btn-secondary"
                onClick={() => setShowCreateModal(false)}
              >
                Cancel
              </button>
              <button 
                className="btn"
                onClick={handleCreate}
                disabled={creating || !createForm.user_email}
              >
                {creating ? 'Creating...' : 'Create Request'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showEditModal && editingRequest && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Edit Reset Request</h2>
              <button 
                className="modal-close"
                onClick={() => setShowEditModal(false)}
              >
                ×
              </button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select 
                    className="form-select"
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm({...editForm, status: e.target.value as any})}
                  >
                    <option value="">Select status</option>
                    {RESET_REQUEST_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Verification Step</label>
                  <input 
                    type="number"
                    min="1"
                    max="5"
                    className="form-input"
                    value={editForm.verification_step || ''}
                    onChange={(e) => setEditForm({...editForm, verification_step: Number(e.target.value)})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Failure Reason</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={editForm.failure_reason || ''}
                    onChange={(e) => setEditForm({...editForm, failure_reason: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Completed At</label>
                  <input 
                    type="datetime-local"
                    className="form-input"
                    value={editForm.completed_at || ''}
                    onChange={(e) => setEditForm({...editForm, completed_at: e.target.value})}
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button 
                className="btn-secondary"
                onClick={() => setShowEditModal(false)}
              >
                Cancel
              </button>
              <button 
                className="btn"
                onClick={handleUpdate}
                disabled={updating}
              >
                {updating ? 'Updating...' : 'Update Request'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>
          {toast}
          <button 
            className="modal-close"
            onClick={() => setToast(null)}
            style={{marginLeft: '1rem'}}
          >
            ×
          </button>
        </div>
      )}
    </div>
  )
}

export default ResetRequestsPage
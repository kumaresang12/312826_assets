import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { 
  AttendanceRecord, 
  AttendanceRecordCreate, 
  AttendanceRecordUpdate,
  AttendanceRecordListParams,
  Department, 
  User,
  STATUS_OPTIONS,
  APPROVAL_STATUS_OPTIONS,
  Status,
  ApprovalStatus
} from '../types'
import { 
  get_attendance_records,
  create_attendance_record,
  update_attendance_record,
  delete_attendance_record,
  approve_attendance_record,
  bulk_approve_attendance,
  get_departments,
  get_users
} from '../api-client'

export default function AttendancePage() {
  const navigate = useNavigate()
  const [records, setRecords] = useState<AttendanceRecord[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingRecord, setEditingRecord] = useState<AttendanceRecord | null>(null)
  const [selectedRecords, setSelectedRecords] = useState<string[]>([])
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<AttendanceRecordListParams>({})
  const [createForm, setCreateForm] = useState<AttendanceRecordCreate>({
    user_id: '',
    date: '',
    status: 'present'
  })
  const [editForm, setEditForm] = useState<AttendanceRecordUpdate>({})
  const [pagination, setPagination] = useState({
    page: 1,
    page_size: 20,
    total: 0,
    total_pages: 0
  })

  useEffect(() => {
    loadData()
    loadDepartments()
    loadUsers()
  }, [filters])

  const loadData = async () => {
    try {
      setLoading(true)
      const response = await get_attendance_records(filters)
      setRecords(response.data)
      setPagination({
        page: response.page,
        page_size: response.page_size,
        total: response.total,
        total_pages: response.total_pages
      })
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadDepartments = async () => {
    try {
      const data = await get_departments()
      setDepartments(data)
    } catch (error) {
      console.error('Failed to load departments:', error)
    }
  }

  const loadUsers = async () => {
    try {
      const response = await get_users()
      setUsers(response.data)
    } catch (error) {
      console.error('Failed to load users:', error)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await create_attendance_record(createForm)
      setShowCreateModal(false)
      setCreateForm({ user_id: '', date: '', status: 'present' })
      loadData()
      setToast('Attendance record created successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingRecord) return
    try {
      await update_attendance_record(editingRecord.id, editForm)
      setShowEditModal(false)
      setEditingRecord(null)
      setEditForm({})
      loadData()
      setToast('Attendance record updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this attendance record?')) return
    try {
      await delete_attendance_record(id)
      loadData()
      setToast('Attendance record deleted successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleApprove = async (id: string) => {
    try {
      await approve_attendance_record(id)
      loadData()
      setToast('Attendance record approved successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleBulkApprove = async () => {
    if (selectedRecords.length === 0) {
      setToast('Please select records to approve')
      return
    }
    try {
      await bulk_approve_attendance({ record_ids: selectedRecords })
      setSelectedRecords([])
      loadData()
      setToast('Selected records approved successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const openEditModal = (record: AttendanceRecord) => {
    setEditingRecord(record)
    setEditForm({
      status: record.status,
      check_in_time: record.check_in_time || '',
      check_out_time: record.check_out_time || '',
      notes: record.notes || ''
    })
    setShowEditModal(true)
  }

  const getStatusBadge = (status: Status) => {
    const badgeClass = `badge badge-${status.replace('_', '-')}`
    return <span className={badgeClass}>{status.replace('_', ' ')}</span>
  }

  const getApprovalBadge = (status: ApprovalStatus) => {
    return <span className={`badge badge-${status}`}>{status}</span>
  }

  const columns: Column<AttendanceRecord>[] = [
    { key: 'date', header: 'Date' },
    { key: 'user_name', header: 'Teacher' },
    { key: 'department_name', header: 'Department' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => getStatusBadge(value as Status)
    },
    { key: 'check_in_time', header: 'Check In' },
    { key: 'check_out_time', header: 'Check Out' },
    {
      key: 'approval_status',
      header: 'Approval',
      render: (value) => getApprovalBadge(value as ApprovalStatus)
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, record) => (
        <div className="actions">
          <button 
            className="btn btn-sm btn-secondary"
            onClick={() => openEditModal(record)}
          >
            Edit
          </button>
          <button 
            className="btn btn-sm btn-danger"
            onClick={() => handleDelete(record.id)}
          >
            Delete
          </button>
          {record.approval_status === 'pending' && (
            <button 
              className="btn btn-sm btn-success"
              onClick={() => handleApprove(record.id)}
            >
              Approve
            </button>
          )}
          <input
            type="checkbox"
            checked={selectedRecords.includes(record.id)}
            onChange={(e) => {
              if (e.target.checked) {
                setSelectedRecords([...selectedRecords, record.id])
              } else {
                setSelectedRecords(selectedRecords.filter(id => id !== record.id))
              }
            }}
          />
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Attendance Management</h1>
        <p className="page-subtitle">Manage teacher attendance records and approvals</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Teacher</label>
          <select 
            className="form-select"
            value={filters.user_id || ''}
            onChange={(e) => setFilters({ ...filters, user_id: e.target.value || undefined })}
          >
            <option value="">All Teachers</option>
            {users.map(user => (
              <option key={user.id} value={user.id}>
                {user.full_name || `${user.first_name} ${user.last_name}`}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select 
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as Status || undefined })}
          >
            <option value="">All Status</option>
            {STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status.replace('_', ' ')}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Date From</label>
          <input 
            type="date"
            className="form-input"
            value={filters.date_from || ''}
            onChange={(e) => setFilters({ ...filters, date_from: e.target.value || undefined })}
          />
        </div>

        <div className="filter-group">
          <label className="filter-label">Date To</label>
          <input 
            type="date"
            className="form-input"
            value={filters.date_to || ''}
            onChange={(e) => setFilters({ ...filters, date_to: e.target.value || undefined })}
          />
        </div>

        <div className="filter-group">
          <label className="filter-label">Approval</label>
          <select 
            className="form-select"
            value={filters.approval_status || ''}
            onChange={(e) => setFilters({ ...filters, approval_status: e.target.value as ApprovalStatus || undefined })}
          >
            <option value="">All Approvals</option>
            {APPROVAL_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Department</label>
          <select 
            className="form-select"
            value={filters.department_id || ''}
            onChange={(e) => setFilters({ ...filters, department_id: e.target.value || undefined })}
          >
            <option value="">All Departments</option>
            {departments.map(dept => (
              <option key={dept.id} value={dept.id}>{dept.name}</option>
            ))}
          </select>
        </div>

        <button className="btn btn-secondary" onClick={loadData}>
          Refresh
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Attendance Records</h2>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            {selectedRecords.length > 0 && (
              <button 
                className="btn btn-success"
                onClick={handleBulkApprove}
              >
                Bulk Approve ({selectedRecords.length})
              </button>
            )}
            <button 
              className="btn btn-primary"
              onClick={() => setShowCreateModal(true)}
            >
              + Add Record
            </button>
          </div>
        </div>
        <div className="card-body">
          <DataTable 
            data={records}
            columns={columns}
            loading={loading}
            emptyMessage="No attendance records found"
          />
        </div>
      </div>

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Add Attendance Record</h3>
              <button 
                className="modal-close"
                onClick={() => setShowCreateModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Teacher</label>
                  <select 
                    className="form-select"
                    value={createForm.user_id}
                    onChange={(e) => setCreateForm({ ...createForm, user_id: e.target.value })}
                    required
                  >
                    <option value="">Select Teacher</option>
                    {users.map(user => (
                      <option key={user.id} value={user.id}>
                        {user.full_name || `${user.first_name} ${user.last_name}`}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label required">Date</label>
                  <input 
                    type="date"
                    className="form-input"
                    value={createForm.date}
                    onChange={(e) => setCreateForm({ ...createForm, date: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label required">Status</label>
                  <select 
                    className="form-select"
                    value={createForm.status}
                    onChange={(e) => setCreateForm({ ...createForm, status: e.target.value as Status })}
                    required
                  >
                    {STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Check In Time</label>
                  <input 
                    type="time"
                    className="form-input"
                    value={createForm.check_in_time || ''}
                    onChange={(e) => setCreateForm({ ...createForm, check_in_time: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Check Out Time</label>
                  <input 
                    type="time"
                    className="form-input"
                    value={createForm.check_out_time || ''}
                    onChange={(e) => setCreateForm({ ...createForm, check_out_time: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea 
                    className="form-textarea"
                    value={createForm.notes || ''}
                    onChange={(e) => setCreateForm({ ...createForm, notes: e.target.value })}
                  />
                </div>
              </div>
              <div style={{ padding: '1.5rem', borderTop: '1px solid var(--gray-200)', display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                <button 
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingRecord && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit Attendance Record</h3>
              <button 
                className="modal-close"
                onClick={() => setShowEditModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select 
                    className="form-select"
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value as Status })}
                  >
                    {STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Check In Time</label>
                  <input 
                    type="time"
                    className="form-input"
                    value={editForm.check_in_time || ''}
                    onChange={(e) => setEditForm({ ...editForm, check_in_time: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Check Out Time</label>
                  <input 
                    type="time"
                    className="form-input"
                    value={editForm.check_out_time || ''}
                    onChange={(e) => setEditForm({ ...editForm, check_out_time: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea 
                    className="form-textarea"
                    value={editForm.notes || ''}
                    onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                  />
                </div>
              </div>
              <div style={{ padding: '1.5rem', borderTop: '1px solid var(--gray-200)', display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                <button 
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowEditModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'success' : 'error'}`}>
          {toast}
          <button 
            style={{ marginLeft: '1rem', background: 'none', border: 'none', fontSize: '1.2rem' }}
            onClick={() => setToast(null)}
          >
            ×
          </button>
        </div>
      )}
    </div>
  )
}
import { useState, useEffect } from 'react'
import { get_all_users } from '../api-client'
import type { UserListResponse, UserListParams } from '../types'
import { ROLE_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function UsersPage() {
  const [users, setUsers] = useState<UserListResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<UserListParams>({ active_only: true })
  const [selectedRoles, setSelectedRoles] = useState<string[]>([])
  const [toast, setToast] = useState<string | null>(null)
  const [detailModalOpen, setDetailModalOpen] = useState(false)
  const [selectedUser, setSelectedUser] = useState<any>(null)

  useEffect(() => {
    loadUsers()
  }, [filters])

  const loadUsers = async () => {
    setLoading(true)
    try {
      const params = { ...filters, role: selectedRoles.length > 0 ? selectedRoles : undefined }
      const data = await get_all_users(params)
      setUsers(data)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleRoleChange = (role: string, checked: boolean) => {
    const newRoles = checked
      ? [...selectedRoles, role]
      : selectedRoles.filter(r => r !== role)
    setSelectedRoles(newRoles)
    setFilters({ ...filters, role: newRoles })
  }

  const handleViewDetails = (user: any) => {
    setSelectedUser(user)
    setDetailModalOpen(true)
  }

  const getRoleClassName = (role: string) => {
    switch (role) {
      case 'PATIENT': return 'status-pill status-completed'
      case 'DOCTOR': return 'status-pill status-pending'
      case 'ADMIN': return 'status-pill status-no-show'
      default: return 'status-pill'
    }
  }

  const columns: Column<any>[] = [
    { key: 'first_name', header: 'Name', render: (_, row) => `${row.first_name} ${row.last_name}` },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (value) => <span className={getRoleClassName(String(value))}>{value}</span> },
    {
      key: 'is_active',
      header: 'Status',
      render: (value) => (
        <span className={value ? 'status-pill status-confirmed' : 'status-pill status-cancelled'}>
          {value ? 'Active' : 'Inactive'}
        </span>
      )
    },
    {
      key: 'last_login',
      header: 'Last Login',
      render: (value) => value ? new Date(value).toLocaleDateString() : 'Never'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button
          className="btn btn-outline"
          onClick={() => handleViewDetails(row)}
        >
          View Details
        </button>
      )
    }
  ]

  return (
    <>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">User Management</h2>
        </div>

        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Role</label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {ROLE_OPTIONS.map(role => (
                <label key={role} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <input
                    type="checkbox"
                    checked={selectedRoles.includes(role)}
                    onChange={(e) => handleRoleChange(role, e.target.checked)}
                  />
                  {role}
                </label>
              ))}
            </div>
          </div>
          <div className="filter-group">
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <input
                type="checkbox"
                checked={filters.active_only ?? true}
                onChange={(e) => setFilters({ ...filters, active_only: e.target.checked })}
              />
              Active Only
            </label>
          </div>
          <div className="filter-group">
            <label className="filter-label">Search</label>
            <input
              type="text"
              className="input"
              placeholder="Search by name or email"
              value={filters.search || ''}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            />
          </div>
          <button className="btn btn-outline" onClick={loadUsers}>
            Refresh
          </button>
        </div>

        <DataTable
          data={users?.data || []}
          columns={columns}
          loading={loading}
          emptyMessage="No users found."
        />
      </div>

      {/* User Detail Modal */}
      {detailModalOpen && selectedUser && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">User Details</h3>
              <button className="close-btn" onClick={() => setDetailModalOpen(false)}>×</button>
            </div>
            <div style={{ display: 'grid', gap: '1rem' }}>
              <div><strong>ID:</strong> {selectedUser.id}</div>
              <div><strong>Name:</strong> {selectedUser.first_name} {selectedUser.last_name}</div>
              <div><strong>Email:</strong> {selectedUser.email}</div>
              <div><strong>Role:</strong> <span className={getRoleClassName(selectedUser.role)}>{selectedUser.role}</span></div>
              <div><strong>Status:</strong> <span className={selectedUser.is_active ? 'status-pill status-confirmed' : 'status-pill status-cancelled'}>{selectedUser.is_active ? 'Active' : 'Inactive'}</span></div>
              <div><strong>Last Login:</strong> {selectedUser.last_login ? new Date(selectedUser.last_login).toLocaleString() : 'Never'}</div>
              <div><strong>Created:</strong> {new Date(selectedUser.created_at).toLocaleString()}</div>
            </div>
            <div className="form-actions">
              <button className="btn btn-outline" onClick={() => setDetailModalOpen(false)}>
                Close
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
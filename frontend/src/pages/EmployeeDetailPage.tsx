import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_employee, update_employee } from '../api-client'
import type { EmployeeResponse, EmployeeRequest } from '../types'
import { EMPLOYEE_STATUS_OPTIONS, DATA_ACCESS_LEVEL_OPTIONS } from '../types'

export default function EmployeeDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [employee, setEmployee] = useState<EmployeeResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [form, setForm] = useState<EmployeeRequest>({
    email: '',
    first_name: '',
    last_name: '',
    department: '',
    role: '',
    data_access_level: 'PUBLIC',
    status: 'ACTIVE'
  })

  const loadData = async () => {
    if (!id) return
    try {
      setLoading(true)
      setError(null)
      const data = await get_employee(id)
      setEmployee(data)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [id])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleEdit = () => {
    if (!employee) return
    setForm({
      email: employee.email,
      first_name: employee.first_name,
      last_name: employee.last_name,
      employee_number: employee.employee_number,
      department: employee.department,
      role: employee.role,
      location: employee.location,
      manager_id: employee.manager_id,
      hire_date: employee.hire_date,
      data_access_level: employee.data_access_level,
      status: employee.status
    })
    setShowEditModal(true)
  }

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!employee) return
    try {
      const updatedEmployee = await update_employee(employee.id, form)
      setEmployee(updatedEmployee)
      setShowEditModal(false)
      setToast('Employee updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleBack = () => {
    navigate(-1)
  }

  if (loading) return <div className="loading">Loading employee...</div>
  if (error) return <div className="error">Error: {error}</div>
  if (!employee) return <div className="empty-state">Employee not found</div>

  return (
    <div>
      {toast && <div className="toast">{toast}</div>}
      
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Employee Details</h2>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn btn-secondary" onClick={handleBack}>
              Back
            </button>
            <button className="btn btn-primary" onClick={handleEdit}>
              Edit
            </button>
          </div>
        </div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">ID</div>
              <div className="detail-value">{employee.id}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Email</div>
              <div className="detail-value">{employee.email}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">First Name</div>
              <div className="detail-value">{employee.first_name}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Last Name</div>
              <div className="detail-value">{employee.last_name}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Employee Number</div>
              <div className="detail-value">{employee.employee_number || 'N/A'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Department</div>
              <div className="detail-value">{employee.department}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Role</div>
              <div className="detail-value">{employee.role}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Location</div>
              <div className="detail-value">{employee.location || 'N/A'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Manager ID</div>
              <div className="detail-value">{employee.manager_id || 'N/A'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Hire Date</div>
              <div className="detail-value">{employee.hire_date || 'N/A'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Data Access Level</div>
              <div className="detail-value">
                <span className={`pill pill-${employee.data_access_level.toLowerCase().replace('_', '-')}`}>
                  {employee.data_access_level}
                </span>
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value">
                <span className={`pill pill-${employee.status.toLowerCase()}`}>
                  {employee.status}
                </span>
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created At</div>
              <div className="detail-value">{new Date(employee.created_at).toLocaleString()}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Updated At</div>
              <div className="detail-value">{new Date(employee.updated_at).toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>

      {showEditModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Employee</h3>
              <button className="close-btn" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleUpdate}>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input
                  type="email"
                  className="input"
                  required
                  value={form.email}
                  onChange={e => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">First Name *</label>
                <input
                  type="text"
                  className="input"
                  required
                  value={form.first_name}
                  onChange={e => setForm({ ...form, first_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name *</label>
                <input
                  type="text"
                  className="input"
                  required
                  value={form.last_name}
                  onChange={e => setForm({ ...form, last_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Employee Number</label>
                <input
                  type="text"
                  className="input"
                  value={form.employee_number || ''}
                  onChange={e => setForm({ ...form, employee_number: e.target.value || undefined })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Department *</label>
                <input
                  type="text"
                  className="input"
                  required
                  value={form.department}
                  onChange={e => setForm({ ...form, department: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Role *</label>
                <input
                  type="text"
                  className="input"
                  required
                  value={form.role}
                  onChange={e => setForm({ ...form, role: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Location</label>
                <input
                  type="text"
                  className="input"
                  value={form.location || ''}
                  onChange={e => setForm({ ...form, location: e.target.value || undefined })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Hire Date</label>
                <input
                  type="date"
                  className="input"
                  value={form.hire_date || ''}
                  onChange={e => setForm({ ...form, hire_date: e.target.value || undefined })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Data Access Level *</label>
                <select
                  className="select"
                  required
                  value={form.data_access_level}
                  onChange={e => setForm({ ...form, data_access_level: e.target.value as any })}
                >
                  {DATA_ACCESS_LEVEL_OPTIONS.map(level => (
                    <option key={level} value={level}>{level}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status *</label>
                <select
                  className="select"
                  required
                  value={form.status}
                  onChange={e => setForm({ ...form, status: e.target.value as any })}
                >
                  {EMPLOYEE_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
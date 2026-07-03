import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_employee, update_employee, get_onboarding_progress } from '../api-client'
import type { EmployeeResponse, UpdateEmployeeRequest, OnboardingProgressResponse } from '../types'
import { EMPLOYEE_ROLE_OPTIONS, EMPLOYEE_STATUS_OPTIONS } from '../types'

export default function EmployeeDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [employee, setEmployee] = useState<EmployeeResponse | null>(null)
  const [progress, setProgress] = useState<OnboardingProgressResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editForm, setEditForm] = useState<UpdateEmployeeRequest | null>(null)

  useEffect(() => {
    if (id) {
      loadEmployeeData()
    }
  }, [id])

  const loadEmployeeData = async () => {
    if (!id) return
    setLoading(true)
    setError(null)
    try {
      const [employeeData, progressData] = await Promise.all([
        get_employee(id),
        get_onboarding_progress({ employee_id: id })
      ])
      setEmployee(employeeData)
      setProgress(progressData.progress)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!employee || !editForm) return
    try {
      const updatedEmployee = await update_employee(employee.id, editForm)
      setEmployee(updatedEmployee)
      setShowEditModal(false)
      setEditForm(null)
      setToast('Employee updated successfully')
      setTimeout(() => setToast(null), 3000)
    } catch (e) {
      setToast((e as Error).message)
      setTimeout(() => setToast(null), 3000)
    }
  }

  const openEditModal = () => {
    if (!employee) return
    setEditForm({
      first_name: employee.first_name,
      last_name: employee.last_name,
      email: employee.email,
      role: employee.role,
      manager_id: employee.manager_id,
      buddy_id: employee.buddy_id,
      start_date: employee.start_date,
      status: employee.status
    })
    setShowEditModal(true)
  }

  if (loading) {
    return (
      <div className="page-header">
        <h1 className="page-title">Employee Details</h1>
        <div className="loading-spinner"></div>
      </div>
    )
  }

  if (error || !employee) {
    return (
      <div className="page-header">
        <h1 className="page-title">Employee Details</h1>
        <div className="toast toast-error">Error: {error || 'Employee not found'}</div>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{employee.first_name} {employee.last_name}</h1>
        <p className="page-subtitle">Employee details and onboarding progress</p>
        <div className="action-buttons">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
          <button className="btn btn-primary" onClick={openEditModal}>
            Edit
          </button>
        </div>
      </div>

      <div className="detail-grid">
        <div className="detail-section">
          <h3 className="detail-section-title">Basic Information</h3>
          <div className="detail-field">
            <div className="detail-field-label">Employee ID</div>
            <div className="detail-field-value">{employee.id}</div>
          </div>
          <div className="detail-field">
            <div className="detail-field-label">Email</div>
            <div className="detail-field-value">{employee.email}</div>
          </div>
          <div className="detail-field">
            <div className="detail-field-label">Role</div>
            <div className="detail-field-value">
              <span className={`badge badge-${employee.role}`}>{employee.role}</span>
            </div>
          </div>
          <div className="detail-field">
            <div className="detail-field-label">Status</div>
            <div className="detail-field-value">
              <span className={`badge badge-${employee.status}`}>{employee.status}</span>
            </div>
          </div>
        </div>

        <div className="detail-section">
          <h3 className="detail-section-title">Employment Details</h3>
          <div className="detail-field">
            <div className="detail-field-label">Start Date</div>
            <div className="detail-field-value">{employee.start_date}</div>
          </div>
          <div className="detail-field">
            <div className="detail-field-label">Days Since Start</div>
            <div className="detail-field-value">
              <span className={employee.days_since_start > 60 ? 'warning-text' : ''}>
                {employee.days_since_start} days
              </span>
            </div>
          </div>
          <div className="detail-field">
            <div className="detail-field-label">Manager ID</div>
            <div className="detail-field-value">{employee.manager_id}</div>
          </div>
          <div className="detail-field">
            <div className="detail-field-label">Buddy ID</div>
            <div className="detail-field-value">{employee.buddy_id || 'Not assigned'}</div>
          </div>
        </div>

        <div className="detail-section">
          <h3 className="detail-section-title">System Info</h3>
          <div className="detail-field">
            <div className="detail-field-label">Created</div>
            <div className="detail-field-value">{new Date(employee.created_at).toLocaleDateString()}</div>
          </div>
          <div className="detail-field">
            <div className="detail-field-label">Last Updated</div>
            <div className="detail-field-value">{new Date(employee.updated_at).toLocaleDateString()}</div>
          </div>
        </div>
      </div>

      <div className="card">
        <h3>Onboarding Progress History</h3>
        {progress.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-title">No progress records found</div>
          </div>
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Milestone Day</th>
                  <th>Training Rate</th>
                  <th>Role Clarity</th>
                  <th>Engagement</th>
                  <th>Time to First Task</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {progress.map(p => (
                  <tr key={p.id}>
                    <td>{p.milestone_day} days</td>
                    <td>
                      {p.training_completion_rate 
                        ? `${Math.round(p.training_completion_rate * 100)}%`
                        : '-'
                      }
                    </td>
                    <td>
                      {p.role_clarity_score ? (
                        <div>
                          <div className="progress-bar">
                            <div 
                              className={`progress-fill ${
                                p.role_clarity_score >= 7 ? '' : 
                                p.role_clarity_score >= 4 ? 'warning' : 'danger'
                              }`}
                              style={{ width: `${(p.role_clarity_score / 10) * 100}%` }}
                            ></div>
                          </div>
                          <span>{p.role_clarity_score}/10</span>
                        </div>
                      ) : '-'}
                    </td>
                    <td>
                      {p.engagement_score ? (
                        <div>
                          <div className="progress-bar">
                            <div 
                              className={`progress-fill ${
                                p.engagement_score >= 7 ? '' : 
                                p.engagement_score >= 4 ? 'warning' : 'danger'
                              }`}
                              style={{ width: `${(p.engagement_score / 10) * 100}%` }}
                            ></div>
                          </div>
                          <span>{p.engagement_score}/10</span>
                        </div>
                      ) : '-'}
                    </td>
                    <td>
                      {p.time_to_first_task_days 
                        ? `${p.time_to_first_task_days} days`
                        : '-'
                      }
                    </td>
                    <td>{new Date(p.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showEditModal && editForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit Employee</h2>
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
                  <label className="form-label required">First Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.first_name}
                    onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Last Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.last_name}
                    onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={editForm.email}
                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Role</label>
                  <select
                    className="form-input"
                    value={editForm.role}
                    onChange={(e) => setEditForm({ ...editForm, role: e.target.value as any })}
                    required
                  >
                    {EMPLOYEE_ROLE_OPTIONS.map(role => (
                      <option key={role} value={role}>{role}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Status</label>
                  <select
                    className="form-input"
                    value={editForm.status}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value as any })}
                    required
                  >
                    {EMPLOYEE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Manager ID</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.manager_id}
                    onChange={(e) => setEditForm({ ...editForm, manager_id: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Buddy ID</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.buddy_id || ''}
                    onChange={(e) => setEditForm({ ...editForm, buddy_id: e.target.value || null })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Start Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={editForm.start_date}
                    onChange={(e) => setEditForm({ ...editForm, start_date: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowEditModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Employee
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}
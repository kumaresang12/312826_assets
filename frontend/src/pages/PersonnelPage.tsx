import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { 
  get_personnel, 
  create_personnel, 
  update_personnel, 
  delete_personnel 
} from '../api-client'
import type { 
  PersonnelResponse, 
  PersonnelRequest, 
  PersonnelListParams,
  PersonnelRole,
  PersonnelDepartment
} from '../types'
import { PERSONNEL_ROLE_OPTIONS, PERSONNEL_DEPARTMENT_OPTIONS } from '../types'

export default function PersonnelPage() {
  const [personnel, setPersonnel] = useState<PersonnelResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<PersonnelListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingPersonnel, setEditingPersonnel] = useState<PersonnelResponse | null>(null)
  const [formData, setFormData] = useState<PersonnelRequest>({
    employee_id: '',
    name: '',
    email: '',
    role: 'operator',
    department: 'production',
    phone: '',
    skills: [],
    certifications: []
  })
  const [skillsText, setSkillsText] = useState('')
  const [certificationsText, setCertificationsText] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const loadPersonnel = async (params: PersonnelListParams = {}) => {
    try {
      setLoading(true)
      setError(null)
      const response = await get_personnel(params)
      setPersonnel(response.items)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPersonnel(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof PersonnelListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === '' ? undefined : value
    }))
  }

  const parseArrayFromText = (text: string): string[] => {
    if (!text.trim()) return []
    try {
      const parsed = JSON.parse(text)
      return Array.isArray(parsed) ? parsed : text.split(',').map(s => s.trim()).filter(Boolean)
    } catch {
      return text.split(',').map(s => s.trim()).filter(Boolean)
    }
  }

  const handleCreate = async () => {
    try {
      setSubmitting(true)
      const payload = {
        ...formData,
        skills: parseArrayFromText(skillsText),
        certifications: parseArrayFromText(certificationsText)
      }
      const newPersonnel = await create_personnel(payload)
      setPersonnel(prev => [newPersonnel, ...prev])
      setShowCreateModal(false)
      resetForm()
      setToast('Personnel created successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = async () => {
    if (!editingPersonnel) return
    try {
      setSubmitting(true)
      const payload = {
        ...formData,
        skills: parseArrayFromText(skillsText),
        certifications: parseArrayFromText(certificationsText)
      }
      const updatedPersonnel = await update_personnel(editingPersonnel.id, payload)
      setPersonnel(prev => prev.map(p => p.id === updatedPersonnel.id ? updatedPersonnel : p))
      setEditingPersonnel(null)
      resetForm()
      setToast('Personnel updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this personnel record?')) return
    try {
      await delete_personnel(id)
      setPersonnel(prev => prev.filter(p => p.id !== id))
      setToast('Personnel deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openEditModal = (person: PersonnelResponse) => {
    setEditingPersonnel(person)
    setFormData({
      employee_id: person.employee_id,
      name: person.name,
      email: person.email,
      role: person.role,
      department: person.department,
      phone: person.phone || '',
      skills: person.skills,
      certifications: person.certifications
    })
    setSkillsText(JSON.stringify(person.skills))
    setCertificationsText(JSON.stringify(person.certifications))
  }

  const resetForm = () => {
    setFormData({
      employee_id: '',
      name: '',
      email: '',
      role: 'operator',
      department: 'production',
      phone: '',
      skills: [],
      certifications: []
    })
    setSkillsText('')
    setCertificationsText('')
  }

  const closeModal = () => {
    setShowCreateModal(false)
    setEditingPersonnel(null)
    resetForm()
  }

  const getRoleBadge = (role: PersonnelRole) => {
    const badgeClass = {
      manager: 'badge-primary',
      supervisor: 'badge-primary',
      engineer: 'badge-success',
      technician: 'badge-warning',
      operator: 'badge-secondary'
    }[role]
    return <span className={`badge ${badgeClass}`}>{role}</span>
  }

  const columns: Column<PersonnelResponse>[] = [
    { key: 'employee_id', header: 'Employee ID' },
    { key: 'name', header: 'Name' },
    { 
      key: 'role', 
      header: 'Role',
      render: (_, row) => getRoleBadge(row.role)
    },
    { key: 'department', header: 'Department' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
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
          <button 
            className="btn btn-sm btn-danger" 
            onClick={() => handleDelete(row.id)}
          >
            Delete
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Personnel</h1>
        <button 
          className="btn btn-primary" 
          onClick={() => setShowCreateModal(true)}
        >
          + Add Personnel
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search personnel..."
            value={filters.search || ''}
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Role</label>
          <select
            className="select"
            value={filters.role || ''}
            onChange={(e) => handleFilterChange('role', e.target.value)}
          >
            <option value="">All Roles</option>
            {PERSONNEL_ROLE_OPTIONS.map(role => (
              <option key={role} value={role}>{role}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Department</label>
          <select
            className="select"
            value={filters.department || ''}
            onChange={(e) => handleFilterChange('department', e.target.value)}
          >
            <option value="">All Departments</option>
            {PERSONNEL_DEPARTMENT_OPTIONS.map(dept => (
              <option key={dept} value={dept}>{dept}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <button 
            className="btn btn-secondary" 
            onClick={() => loadPersonnel(filters)}
            style={{ marginTop: '20px' }}
          >
            Refresh
          </button>
        </div>
      </div>

      <DataTable 
        data={personnel}
        columns={columns}
        loading={loading}
        error={error}
        emptyMessage="No personnel found."
      />

      {(showCreateModal || editingPersonnel) && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingPersonnel ? 'Edit Personnel' : 'Create Personnel'}
              </h2>
              <button className="modal-close" onClick={closeModal}>×</button>
            </div>
            
            <div className="form-group">
              <label className="form-label required">Employee ID</label>
              <input
                type="text"
                className="form-input"
                value={formData.employee_id}
                onChange={(e) => setFormData(prev => ({ ...prev, employee_id: e.target.value }))}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label required">Name</label>
              <input
                type="text"
                className="form-input"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label required">Email</label>
              <input
                type="email"
                className="form-input"
                value={formData.email}
                onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label required">Role</label>
              <select
                className="form-select"
                value={formData.role}
                onChange={(e) => setFormData(prev => ({ ...prev, role: e.target.value as PersonnelRole }))}
                required
              >
                {PERSONNEL_ROLE_OPTIONS.map(role => (
                  <option key={role} value={role}>{role}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label required">Department</label>
              <select
                className="form-select"
                value={formData.department}
                onChange={(e) => setFormData(prev => ({ ...prev, department: e.target.value as PersonnelDepartment }))}
                required
              >
                {PERSONNEL_DEPARTMENT_OPTIONS.map(dept => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Phone</label>
              <input
                type="tel"
                className="form-input"
                value={formData.phone}
                onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Skills (JSON array or comma-separated)</label>
              <textarea
                className="form-textarea"
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                placeholder='["skill1", "skill2"] or skill1, skill2'
              />
            </div>

            <div className="form-group">
              <label className="form-label">Certifications (JSON array or comma-separated)</label>
              <textarea
                className="form-textarea"
                value={certificationsText}
                onChange={(e) => setCertificationsText(e.target.value)}
                placeholder='["cert1", "cert2"] or cert1, cert2'
              />
            </div>

            <div className="form-actions">
              <button className="btn btn-secondary" onClick={closeModal} disabled={submitting}>
                Cancel
              </button>
              <button 
                className="btn btn-primary" 
                onClick={editingPersonnel ? handleEdit : handleCreate}
                disabled={submitting || !formData.employee_id || !formData.name || !formData.email}
              >
                {submitting ? 'Saving...' : editingPersonnel ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}
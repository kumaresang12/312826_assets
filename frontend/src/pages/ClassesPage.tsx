import { useState, useEffect } from 'react'
import type { ClassResponse, ClassListParams, CreateClassRequest, UpdateClassRequest, DepartmentResponse, UserResponse } from '../types'
import { get_classes, create_class, update_class, delete_class, get_departments, get_users } from '../api-client'
import { CLASS_STATUS_OPTIONS } from '../types'
import DataTable, { type Column } from '../components/DataTable'

export default function ClassesPage() {
  const [classes, setClasses] = useState<ClassResponse[]>([])
  const [departments, setDepartments] = useState<DepartmentResponse[]>([])
  const [teachers, setTeachers] = useState<UserResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<ClassListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingClass, setEditingClass] = useState<ClassResponse | null>(null)
  const [createForm, setCreateForm] = useState<CreateClassRequest>({
    name: '',
    code: '',
    department_id: '',
    teacher_id: ''
  })
  const [editForm, setEditForm] = useState<UpdateClassRequest | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const loadClasses = async (params: ClassListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_classes(params)
      setClasses(response.data)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadDepartments = async () => {
    try {
      const response = await get_departments()
      setDepartments(response.data)
    } catch (error) {
      console.error('Failed to load departments:', error)
    }
  }

  const loadTeachers = async () => {
    try {
      const response = await get_users({ role: 'teacher' })
      setTeachers(response.data)
    } catch (error) {
      console.error('Failed to load teachers:', error)
    }
  }

  useEffect(() => {
    loadClasses(filters)
  }, [filters])

  useEffect(() => {
    loadDepartments()
    loadTeachers()
  }, [])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newClass = await create_class(createForm)
      setClasses([...classes, newClass])
      setShowCreateModal(false)
      setCreateForm({
        name: '',
        code: '',
        department_id: '',
        teacher_id: ''
      })
      setToast('Class created successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingClass || !editForm) return
    try {
      const updatedClass = await update_class(editingClass.id, editForm)
      setClasses(classes.map(c => c.id === updatedClass.id ? updatedClass : c))
      setShowEditModal(false)
      setEditingClass(null)
      setEditForm(null)
      setToast('Class updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleDelete = async (classItem: ClassResponse) => {
    if (!window.confirm(`Delete class ${classItem.name}?`)) return
    try {
      await delete_class(classItem.id)
      setClasses(classes.filter(c => c.id !== classItem.id))
      setToast('Class deleted successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleEdit = (classItem: ClassResponse) => {
    setEditingClass(classItem)
    setEditForm({
      name: classItem.name,
      code: classItem.code,
      teacher_id: classItem.teacher_id,
      capacity: classItem.capacity || undefined,
      location: classItem.location || '',
      description: classItem.description || '',
      status: classItem.status
    })
    setShowEditModal(true)
  }

  const getStatusBadgeClass = (status: string) => {
    return status === 'active' ? 'badge-green' : 'badge-gray'
  }

  const columns: Column<ClassResponse>[] = [
    { key: 'code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { 
      key: 'teacher_id', 
      header: 'Teacher',
      render: (value) => {
        const teacher = teachers.find(t => t.id === value)
        return teacher ? `${teacher.first_name} ${teacher.last_name}` : 'Unknown'
      }
    },
    { 
      key: 'department_id', 
      header: 'Department',
      render: (value) => {
        const dept = departments.find(d => d.id === value)
        return dept ? dept.name : 'Unknown'
      }
    },
    { key: 'capacity', header: 'Capacity', render: (value) => String(value || '-') },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => <span className={`badge ${getStatusBadgeClass(String(value))}`}>{String(value)}</span>
    },
    { key: 'created_at', header: 'Created', render: (value) => new Date(String(value)).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={() => handleEdit(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-error" onClick={() => handleDelete(row)}>
            Delete
          </button>
        </div>
      )
    }
  ]

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Classes</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Class
        </button>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Department</label>
          <select 
            className="form-select"
            value={filters.department_id || ''}
            onChange={(e) => setFilters({...filters, department_id: e.target.value || undefined})}
          >
            <option value="">All Departments</option>
            {departments.map(dept => (
              <option key={dept.id} value={dept.id}>{dept.name}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Teacher</label>
          <select 
            className="form-select"
            value={filters.teacher_id || ''}
            onChange={(e) => setFilters({...filters, teacher_id: e.target.value || undefined})}
          >
            <option value="">All Teachers</option>
            {teachers.map(teacher => (
              <option key={teacher.id} value={teacher.id}>{teacher.first_name} {teacher.last_name}</option>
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
            {CLASS_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      <DataTable 
        data={classes} 
        columns={columns} 
        loading={loading}
        emptyMessage="No classes found"
      />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Create Class</h2>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-grid form-grid-2">
                  <div className="form-group">
                    <label className="form-label">Name *</label>
                    <input 
                      type="text" 
                      className="form-input"
                      value={createForm.name}
                      onChange={(e) => setCreateForm({...createForm, name: e.target.value})}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Code *</label>
                    <input 
                      type="text" 
                      className="form-input"
                      value={createForm.code}
                      onChange={(e) => setCreateForm({...createForm, code: e.target.value})}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Department *</label>
                    <select 
                      className="form-select"
                      value={createForm.department_id}
                      onChange={(e) => setCreateForm({...createForm, department_id: e.target.value})}
                      required
                    >
                      <option value="">Select Department</option>
                      {departments.map(dept => (
                        <option key={dept.id} value={dept.id}>{dept.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Teacher *</label>
                    <select 
                      className="form-select"
                      value={createForm.teacher_id}
                      onChange={(e) => setCreateForm({...createForm, teacher_id: e.target.value})}
                      required
                    >
                      <option value="">Select Teacher</option>
                      {teachers.map(teacher => (
                        <option key={teacher.id} value={teacher.id}>
                          {teacher.first_name} {teacher.last_name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Capacity</label>
                    <input 
                      type="number" 
                      className="form-input"
                      value={createForm.capacity || ''}
                      onChange={(e) => setCreateForm({...createForm, capacity: e.target.value ? Number(e.target.value) : undefined})}
                      min="1"
                      max="500"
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
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Description</label>
                    <textarea 
                      className="form-input"
                      value={createForm.description || ''}
                      onChange={(e) => setCreateForm({...createForm, description: e.target.value})}
                      rows={3}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Class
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
              <h2 className="modal-title">Edit Class</h2>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-grid form-grid-2">
                  <div className="form-group">
                    <label className="form-label">Name</label>
                    <input 
                      type="text" 
                      className="form-input"
                      value={editForm.name || ''}
                      onChange={(e) => setEditForm({...editForm, name: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Code</label>
                    <input 
                      type="text" 
                      className="form-input"
                      value={editForm.code || ''}
                      onChange={(e) => setEditForm({...editForm, code: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Teacher</label>
                    <select 
                      className="form-select"
                      value={editForm.teacher_id || ''}
                      onChange={(e) => setEditForm({...editForm, teacher_id: e.target.value})}
                    >
                      <option value="">Select Teacher</option>
                      {teachers.map(teacher => (
                        <option key={teacher.id} value={teacher.id}>
                          {teacher.first_name} {teacher.last_name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Capacity</label>
                    <input 
                      type="number" 
                      className="form-input"
                      value={editForm.capacity || ''}
                      onChange={(e) => setEditForm({...editForm, capacity: e.target.value ? Number(e.target.value) : undefined})}
                      min="1"
                      max="500"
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
                    <label className="form-label">Status</label>
                    <select 
                      className="form-select"
                      value={editForm.status || ''}
                      onChange={(e) => setEditForm({...editForm, status: e.target.value as any})}
                    >
                      {CLASS_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Description</label>
                    <textarea 
                      className="form-input"
                      value={editForm.description || ''}
                      onChange={(e) => setEditForm({...editForm, description: e.target.value})}
                      rows={3}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Class
                </button>
              </div>
            </form>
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
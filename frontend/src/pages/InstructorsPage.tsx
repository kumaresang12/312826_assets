import { useState, useEffect } from 'react'
import { list_instructors, create_instructor, update_instructor, delete_instructor, list_departments } from '../api-client'
import type { Instructor, InstructorCreate, InstructorListParams, Department } from '../types'
import { INSTRUCTOR_STATUS_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'
export default function InstructorsPage() {
  const [instructors, setInstructors] = useState<Instructor[]>([])
  const [departments, setDepartments] = useState<Department[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<InstructorListParams>({ page: 1, page_size: 20 })
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<Instructor | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [form, setForm] = useState<InstructorCreate>({ first_name: '', last_name: '', email: '', status: 'active' })
  const loadData = async () => {
    setLoading(true)
    try {
      const [instrRes, deptRes] = await Promise.all([list_instructors(filters), list_departments({ page_size: 100 })])
      setInstructors(instrRes.data)
      setTotal(instrRes.meta.total)
      setTotalPages(instrRes.meta.total_pages)
      setDepartments(deptRes.data)
    } catch (e) { setToast((e as Error).message) }
    finally { setLoading(false) }
  }
  useEffect(() => { loadData() }, [filters])
  const handleSubmit = async () => {
    try {
      if (editing) { await update_instructor(editing.id, form); setToast('Instructor updated') }
      else { await create_instructor(form); setToast('Instructor created') }
      setShowModal(false); setEditing(null); setForm({ first_name: '', last_name: '', email: '', status: 'active' }); loadData()
    } catch (e) { setToast((e as Error).message) }
  }
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this instructor?')) return
    try { await delete_instructor(id); setToast('Instructor deleted'); loadData() } catch (e) { setToast((e as Error).message) }
  }
  const openEdit = (i: Instructor) => {
    setEditing(i)
    setForm({ first_name: i.first_name, last_name: i.last_name, email: i.email, phone: i.phone, department_id: i.department_id, specialization: i.specialization, qualification: i.qualification, hire_date: i.hire_date, status: i.status })
    setShowModal(true)
  }
  const columns: Column<Instructor>[] = [
    { key: 'employee_id', header: 'ID' },
    { key: 'first_name', header: 'Name', render: (_, r) => `${r.first_name} ${r.last_name}` },
    { key: 'email', header: 'Email' },
    { key: 'department_name', header: 'Department', render: v => v || '-' },
    { key: 'specialization', header: 'Specialization', render: v => v || '-' },
    { key: 'status', header: 'Status', render: v => <span className={`badge ${v === 'active' ? 'success' : v === 'on_leave' ? 'warning' : 'secondary'}`}>{String(v)}</span> },
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div className="table-actions">
        <button className="btn btn-secondary btn-sm" onClick={() => openEdit(r)}>Edit</button>
        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(r.id)}>Delete</button>
      </div>
    )}
  ]
  return (
    <div>
      <div className="page-header">
        <div><h2 className="page-title">Instructors</h2><p className="page-subtitle">{total} total instructors</p></div>
        <button className="btn btn-primary" onClick={() => { setEditing(null); setForm({ first_name: '', last_name: '', email: '', status: 'active' }); setShowModal(true) }}>+ Add Instructor</button>
      </div>
      <div className="filters-bar">
        <input className="input" placeholder="Search..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })} />
        <select className="input" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as InstructorListParams['status'] || undefined, page: 1 })}>
          <option value="">All Status</option>
          {INSTRUCTOR_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="input" value={filters.department_id || ''} onChange={e => setFilters({ ...filters, department_id: e.target.value || undefined, page: 1 })}>
          <option value="">All Departments</option>
          {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      </div>
      <DataTable data={instructors} columns={columns} loading={loading} emptyMessage="No instructors found" />
      <div className="pagination">
        <div className="pagination-info">Page {filters.page} of {totalPages}</div>
        <div className="pagination-controls">
          <button className="pagination-btn" disabled={(filters.page || 1) <= 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
          <button className="pagination-btn" disabled={(filters.page || 1) >= totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">{editing ? 'Edit Instructor' : 'Add Instructor'}</h3><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-row">
                <div className="input-group"><label className="input-label required">First Name</label><input className="input" value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} /></div>
                <div className="input-group"><label className="input-label required">Last Name</label><input className="input" value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="input-group"><label className="input-label required">Email</label><input className="input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
                <div className="input-group"><label className="input-label">Phone</label><input className="input" value={form.phone || ''} onChange={e => setForm({ ...form, phone: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="input-group"><label className="input-label">Department</label>
                  <select className="input" value={form.department_id || ''} onChange={e => setForm({ ...form, department_id: e.target.value || undefined })}>
                    <option value="">Select Department</option>
                    {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
                <div className="input-group"><label className="input-label">Hire Date</label><input className="input" type="date" value={form.hire_date || ''} onChange={e => setForm({ ...form, hire_date: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="input-group"><label className="input-label">Specialization</label><input className="input" value={form.specialization || ''} onChange={e => setForm({ ...form, specialization: e.target.value })} /></div>
                <div className="input-group"><label className="input-label">Qualification</label><input className="input" value={form.qualification || ''} onChange={e => setForm({ ...form, qualification: e.target.value })} /></div>
              </div>
              <div className="input-group"><label className="input-label">Status</label>
                <select className="input" value={form.status || 'active'} onChange={e => setForm({ ...form, status: e.target.value as typeof form.status })}>
                  {INSTRUCTOR_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit}>{editing ? 'Update' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  )
}
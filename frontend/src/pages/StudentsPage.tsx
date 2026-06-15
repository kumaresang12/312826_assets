import { useState, useEffect } from 'react'
import { list_students, create_student, update_student, delete_student, list_programs, list_batches } from '../api-client'
import type { Student, StudentCreate, StudentListParams, Program, Batch } from '../types'
import { STUDENT_STATUS_OPTIONS, GENDER_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'
export default function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([])
  const [programs, setPrograms] = useState<Program[]>([])
  const [batches, setBatches] = useState<Batch[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<StudentListParams>({ page: 1, page_size: 20 })
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<Student | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [form, setForm] = useState<StudentCreate>({ first_name: '', last_name: '', email: '', enrollment_date: new Date().toISOString().split('T')[0], status: 'active' })
  const loadData = async () => {
    setLoading(true)
    try {
      const [studRes, progRes, batchRes] = await Promise.all([
        list_students(filters),
        list_programs({ page_size: 100 }),
        list_batches({ page_size: 100 })
      ])
      setStudents(studRes.data)
      setTotal(studRes.meta.total)
      setTotalPages(studRes.meta.total_pages)
      setPrograms(progRes.data)
      setBatches(batchRes.data)
    } catch (e) { setToast((e as Error).message) }
    finally { setLoading(false) }
  }
  useEffect(() => { loadData() }, [filters])
  const handleSubmit = async () => {
    try {
      if (editing) {
        await update_student(editing.id, form)
        setToast('Student updated successfully')
      } else {
        await create_student(form)
        setToast('Student created successfully')
      }
      setShowModal(false)
      setEditing(null)
      setForm({ first_name: '', last_name: '', email: '', enrollment_date: new Date().toISOString().split('T')[0], status: 'active' })
      loadData()
    } catch (e) { setToast((e as Error).message) }
  }
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this student?')) return
    try {
      await delete_student(id)
      setToast('Student deleted')
      loadData()
    } catch (e) { setToast((e as Error).message) }
  }
  const openEdit = (s: Student) => {
    setEditing(s)
    setForm({ first_name: s.first_name, last_name: s.last_name, email: s.email, phone: s.phone, date_of_birth: s.date_of_birth, gender: s.gender, address: s.address, city: s.city, state: s.state, postal_code: s.postal_code, country: s.country, enrollment_date: s.enrollment_date, batch_id: s.batch_id, program_id: s.program_id, status: s.status, notes: s.notes })
    setShowModal(true)
  }
  const columns: Column<Student>[] = [
    { key: 'student_id', header: 'ID' },
    { key: 'first_name', header: 'Name', render: (_, r) => `${r.first_name} ${r.last_name}` },
    { key: 'email', header: 'Email' },
    { key: 'program_name', header: 'Program', render: v => v || '-' },
    { key: 'batch_name', header: 'Batch', render: v => v || '-' },
    { key: 'status', header: 'Status', render: v => <span className={`badge ${v === 'active' ? 'success' : v === 'graduated' ? 'primary' : 'secondary'}`}>{String(v)}</span> },
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div className="table-actions">
        <button className="btn btn-secondary btn-sm" onClick={(e) => { e.stopPropagation(); openEdit(r) }}>Edit</button>
        <button className="btn btn-danger btn-sm" onClick={(e) => { e.stopPropagation(); handleDelete(r.id) }}>Delete</button>
      </div>
    )}
  ]
  return (
    <div>
      <div className="page-header">
        <div><h2 className="page-title">Students</h2><p className="page-subtitle">{total} total students</p></div>
        <button className="btn btn-primary" onClick={() => { setEditing(null); setForm({ first_name: '', last_name: '', email: '', enrollment_date: new Date().toISOString().split('T')[0], status: 'active' }); setShowModal(true) }}>+ Add Student</button>
      </div>
      <div className="filters-bar">
        <input className="input" placeholder="Search..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })} />
        <select className="input" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as StudentListParams['status'] || undefined, page: 1 })}>
          <option value="">All Status</option>
          {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="input" value={filters.program_id || ''} onChange={e => setFilters({ ...filters, program_id: e.target.value || undefined, page: 1 })}>
          <option value="">All Programs</option>
          {programs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select className="input" value={filters.batch_id || ''} onChange={e => setFilters({ ...filters, batch_id: e.target.value || undefined, page: 1 })}>
          <option value="">All Batches</option>
          {batches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
      </div>
      <DataTable data={students} columns={columns} loading={loading} emptyMessage="No students found" />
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
            <div className="modal-header">
              <h3 className="modal-title">{editing ? 'Edit Student' : 'Add Student'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="input-group">
                  <label className="input-label required">First Name</label>
                  <input className="input" value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} />
                </div>
                <div className="input-group">
                  <label className="input-label required">Last Name</label>
                  <input className="input" value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} />
                </div>
              </div>
              <div className="input-group">
                <label className="input-label required">Email</label>
                <input className="input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="input-group">
                  <label className="input-label">Phone</label>
                  <input className="input" value={form.phone || ''} onChange={e => setForm({ ...form, phone: e.target.value })} />
                </div>
                <div className="input-group">
                  <label className="input-label">Gender</label>
                  <select className="input" value={form.gender || ''} onChange={e => setForm({ ...form, gender: e.target.value as typeof form.gender || undefined })}>
                    <option value="">Select</option>
                    {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="input-group">
                  <label className="input-label">Date of Birth</label>
                  <input className="input" type="date" value={form.date_of_birth || ''} onChange={e => setForm({ ...form, date_of_birth: e.target.value })} />
                </div>
                <div className="input-group">
                  <label className="input-label required">Enrollment Date</label>
                  <input className="input" type="date" value={form.enrollment_date} onChange={e => setForm({ ...form, enrollment_date: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="input-group">
                  <label className="input-label">Program</label>
                  <select className="input" value={form.program_id || ''} onChange={e => setForm({ ...form, program_id: e.target.value || undefined })}>
                    <option value="">Select Program</option>
                    {programs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div className="input-group">
                  <label className="input-label">Batch</label>
                  <select className="input" value={form.batch_id || ''} onChange={e => setForm({ ...form, batch_id: e.target.value || undefined })}>
                    <option value="">Select Batch</option>
                    {batches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="input-group">
                <label className="input-label">Status</label>
                <select className="input" value={form.status || 'active'} onChange={e => setForm({ ...form, status: e.target.value as typeof form.status })}>
                  {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="input-group">
                <label className="input-label">Notes</label>
                <textarea className="input" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editing ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  )
}
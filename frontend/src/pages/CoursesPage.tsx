import { useState, useEffect } from 'react'
import { list_courses, create_course, update_course, delete_course, list_programs, list_instructors } from '../api-client'
import type { Course, CourseCreate, CourseListParams, Program, Instructor } from '../types'
import { COURSE_STATUS_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'
export default function CoursesPage() {
  const [courses, setCourses] = useState<Course[]>([])
  const [programs, setPrograms] = useState<Program[]>([])
  const [instructors, setInstructors] = useState<Instructor[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<CourseListParams>({ page: 1, page_size: 20 })
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<Course | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [form, setForm] = useState<CourseCreate>({ code: '', name: '', credits: 0, hours: 0, status: 'active' })
  const loadData = async () => {
    setLoading(true)
    try {
      const [courseRes, progRes, instrRes] = await Promise.all([list_courses(filters), list_programs({ page_size: 100 }), list_instructors({ page_size: 100 })])
      setCourses(courseRes.data)
      setTotal(courseRes.meta.total)
      setTotalPages(courseRes.meta.total_pages)
      setPrograms(progRes.data)
      setInstructors(instrRes.data)
    } catch (e) { setToast((e as Error).message) }
    finally { setLoading(false) }
  }
  useEffect(() => { loadData() }, [filters])
  const handleSubmit = async () => {
    try {
      if (editing) { await update_course(editing.id, form); setToast('Course updated') }
      else { await create_course(form); setToast('Course created') }
      setShowModal(false); setEditing(null); setForm({ code: '', name: '', credits: 0, hours: 0, status: 'active' }); loadData()
    } catch (e) { setToast((e as Error).message) }
  }
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this course?')) return
    try { await delete_course(id); setToast('Course deleted'); loadData() } catch (e) { setToast((e as Error).message) }
  }
  const openEdit = (c: Course) => {
    setEditing(c)
    setForm({ code: c.code, name: c.name, description: c.description, program_id: c.program_id, credits: c.credits, hours: c.hours, instructor_id: c.instructor_id, status: c.status })
    setShowModal(true)
  }
  const columns: Column<Course>[] = [
    { key: 'code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { key: 'program_name', header: 'Program', render: v => v || '-' },
    { key: 'instructor_name', header: 'Instructor', render: v => v || '-' },
    { key: 'credits', header: 'Credits' },
    { key: 'hours', header: 'Hours' },
    { key: 'status', header: 'Status', render: v => <span className={`badge ${v === 'active' ? 'success' : 'secondary'}`}>{String(v)}</span> },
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
        <div><h2 className="page-title">Courses</h2><p className="page-subtitle">{total} total courses</p></div>
        <button className="btn btn-primary" onClick={() => { setEditing(null); setForm({ code: '', name: '', credits: 0, hours: 0, status: 'active' }); setShowModal(true) }}>+ Add Course</button>
      </div>
      <div className="filters-bar">
        <input className="input" placeholder="Search..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })} />
        <select className="input" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as CourseListParams['status'] || undefined, page: 1 })}>
          <option value="">All Status</option>
          {COURSE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="input" value={filters.program_id || ''} onChange={e => setFilters({ ...filters, program_id: e.target.value || undefined, page: 1 })}>
          <option value="">All Programs</option>
          {programs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>
      <DataTable data={courses} columns={columns} loading={loading} emptyMessage="No courses found" />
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
            <div className="modal-header"><h3 className="modal-title">{editing ? 'Edit Course' : 'Add Course'}</h3><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-row">
                <div className="input-group"><label className="input-label required">Code</label><input className="input" value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} /></div>
                <div className="input-group"><label className="input-label required">Name</label><input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
              </div>
              <div className="input-group"><label className="input-label">Description</label><textarea className="input" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
              <div className="form-row">
                <div className="input-group"><label className="input-label">Program</label>
                  <select className="input" value={form.program_id || ''} onChange={e => setForm({ ...form, program_id: e.target.value || undefined })}>
                    <option value="">Select Program</option>
                    {programs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div className="input-group"><label className="input-label">Instructor</label>
                  <select className="input" value={form.instructor_id || ''} onChange={e => setForm({ ...form, instructor_id: e.target.value || undefined })}>
                    <option value="">Select Instructor</option>
                    {instructors.map(i => <option key={i.id} value={i.id}>{i.first_name} {i.last_name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="input-group"><label className="input-label">Credits</label><input className="input" type="number" value={form.credits || 0} onChange={e => setForm({ ...form, credits: Number(e.target.value) })} /></div>
                <div className="input-group"><label className="input-label">Hours</label><input className="input" type="number" value={form.hours || 0} onChange={e => setForm({ ...form, hours: Number(e.target.value) })} /></div>
              </div>
              <div className="input-group"><label className="input-label">Status</label>
                <select className="input" value={form.status || 'active'} onChange={e => setForm({ ...form, status: e.target.value as typeof form.status })}>
                  {COURSE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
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
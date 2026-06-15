import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { list_attendance_sessions, create_attendance_session, start_attendance_session, end_attendance_session, list_courses, list_batches, list_instructors } from '../api-client'
import type { AttendanceSession, AttendanceSessionCreate, AttendanceSessionListParams, Course, Batch, Instructor } from '../types'
import { SESSION_STATUS_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'
export default function AttendanceSessionsPage() {
  const navigate = useNavigate()
  const [sessions, setSessions] = useState<AttendanceSession[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [batches, setBatches] = useState<Batch[]>([])
  const [instructors, setInstructors] = useState<Instructor[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<AttendanceSessionListParams>({ page: 1, page_size: 20 })
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [showModal, setShowModal] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [form, setForm] = useState<AttendanceSessionCreate>({ course_id: '', batch_id: '', instructor_id: '', session_date: new Date().toISOString().split('T')[0] })
  const loadData = async () => {
    setLoading(true)
    try {
      const [sessRes, courseRes, batchRes, instrRes] = await Promise.all([list_attendance_sessions(filters), list_courses({ page_size: 100 }), list_batches({ page_size: 100 }), list_instructors({ page_size: 100 })])
      setSessions(sessRes.data)
      setTotal(sessRes.meta.total)
      setTotalPages(sessRes.meta.total_pages)
      setCourses(courseRes.data)
      setBatches(batchRes.data)
      setInstructors(instrRes.data)
    } catch (e) { setToast((e as Error).message) }
    finally { setLoading(false) }
  }
  useEffect(() => { loadData() }, [filters])
  const handleSubmit = async () => {
    try {
      await create_attendance_session(form)
      setToast('Session created')
      setShowModal(false)
      setForm({ course_id: '', batch_id: '', instructor_id: '', session_date: new Date().toISOString().split('T')[0] })
      loadData()
    } catch (e) { setToast((e as Error).message) }
  }
  const handleStart = async (id: string) => {
    setActionLoading(id)
    try { await start_attendance_session(id); setToast('Session started'); loadData() }
    catch (e) { setToast((e as Error).message) }
    finally { setActionLoading(null) }
  }
  const handleEnd = async (id: string) => {
    setActionLoading(id)
    try { await end_attendance_session(id); setToast('Session ended'); loadData() }
    catch (e) { setToast((e as Error).message) }
    finally { setActionLoading(null) }
  }
  const getInstructorName = (instructor: Instructor): string => {
    return `${instructor.first_name} ${instructor.last_name}`
  }
  const columns: Column<AttendanceSession>[] = [
    { key: 'session_date', header: 'Date' },
    { key: 'course_name', header: 'Course', render: v => v || '-' },
    { key: 'batch_name', header: 'Batch', render: v => v || '-' },
    { key: 'instructor_name', header: 'Instructor', render: v => v || '-' },
    { key: 'present_count', header: 'Attendance', render: (_, r) => `${r.present_count}/${r.total_students}` },
    { key: 'status', header: 'Status', render: v => <span className={`badge ${v === 'in_progress' ? 'success' : v === 'completed' ? 'primary' : v === 'scheduled' ? 'info' : 'secondary'}`}>{String(v)}</span> },
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div className="table-actions">
        {r.status === 'scheduled' && <button className="btn btn-success btn-sm" disabled={actionLoading === r.id} onClick={() => handleStart(r.id)}>{actionLoading === r.id ? '...' : 'Start'}</button>}
        {r.status === 'in_progress' && (
          <>
            <button className="btn btn-primary btn-sm" onClick={() => navigate(`/attendance-sessions/${r.id}/qr-code`)}>QR</button>
            <button className="btn btn-danger btn-sm" disabled={actionLoading === r.id} onClick={() => handleEnd(r.id)}>{actionLoading === r.id ? '...' : 'End'}</button>
          </>
        )}
      </div>
    )}
  ]
  return (
    <div>
      <div className="page-header">
        <div><h2 className="page-title">Attendance Sessions</h2><p className="page-subtitle">{total} total sessions</p></div>
        <button className="btn btn-primary" onClick={() => { setForm({ course_id: courses[0]?.id || '', batch_id: batches[0]?.id || '', instructor_id: instructors[0]?.id || '', session_date: new Date().toISOString().split('T')[0] }); setShowModal(true) }}>+ Create Session</button>
      </div>
      <div className="filters-bar">
        <input className="input" type="date" value={filters.date_from || ''} onChange={e => setFilters({ ...filters, date_from: e.target.value || undefined, page: 1 })} />
        <select className="input" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as AttendanceSessionListParams['status'] || undefined, page: 1 })}>
          <option value="">All Status</option>
          {SESSION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="input" value={filters.course_id || ''} onChange={e => setFilters({ ...filters, course_id: e.target.value || undefined, page: 1 })}>
          <option value="">All Courses</option>
          {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="input" value={filters.batch_id || ''} onChange={e => setFilters({ ...filters, batch_id: e.target.value || undefined, page: 1 })}>
          <option value="">All Batches</option>
          {batches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
      </div>
      <DataTable data={sessions} columns={columns} loading={loading} emptyMessage="No sessions found" />
      {totalPages > 1 && (
        <div className="pagination">
          <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
          <span>Page {filters.page} of {totalPages}</span>
          <button className="btn btn-secondary" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3>Create Attendance Session</h3><button className="btn btn-secondary" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Course *</label>
                <select className="input" value={form.course_id} onChange={e => setForm({ ...form, course_id: e.target.value })}>
                  {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Batch *</label>
                <select className="input" value={form.batch_id} onChange={e => setForm({ ...form, batch_id: e.target.value })}>
                  {batches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Instructor *</label>
                <select className="input" value={form.instructor_id} onChange={e => setForm({ ...form, instructor_id: e.target.value })}>
                  {instructors.map(i => <option key={i.id} value={i.id}>{getInstructorName(i)}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Session Date *</label>
                <input className="input" type="date" value={form.session_date} onChange={e => setForm({ ...form, session_date: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>Create</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  )
}
import { useState, useEffect } from 'react'
import { list_schedules, create_schedule, update_schedule, delete_schedule, list_courses, list_batches, list_instructors, list_rooms } from '../api-client'
import type { Schedule, ScheduleCreate, ScheduleListParams, Course, Batch, Instructor, Room } from '../types'
import { DAY_OF_WEEK_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'
export default function SchedulesPage() {
  const [schedules, setSchedules] = useState<Schedule[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [batches, setBatches] = useState<Batch[]>([])
  const [instructors, setInstructors] = useState<Instructor[]>([])
  const [rooms, setRooms] = useState<Room[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<ScheduleListParams>({ page: 1, page_size: 20 })
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<Schedule | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [form, setForm] = useState<ScheduleCreate>({ course_id: '', batch_id: '', instructor_id: '', day_of_week: 'monday', start_time: '09:00', end_time: '10:00', effective_from: '', is_recurring: true })
  const loadData = async () => {
    setLoading(true)
    try {
      const [schedRes, courseRes, batchRes, instrRes, roomRes] = await Promise.all([list_schedules(filters), list_courses({ page_size: 100 }), list_batches({ page_size: 100 }), list_instructors({ page_size: 100 }), list_rooms({ page_size: 100 })])
      setSchedules(schedRes.data)
      setTotal(schedRes.meta.total)
      setTotalPages(schedRes.meta.total_pages)
      setCourses(courseRes.data)
      setBatches(batchRes.data)
      setInstructors(instrRes.data)
      setRooms(roomRes.data)
    } catch (e) { setToast((e as Error).message) }
    finally { setLoading(false) }
  }
  useEffect(() => { loadData() }, [filters])
  const handleSubmit = async () => {
    try {
      if (editing) { await update_schedule(editing.id, form); setToast('Schedule updated') }
      else { await create_schedule(form); setToast('Schedule created') }
      setShowModal(false); setEditing(null); setForm({ course_id: '', batch_id: '', instructor_id: '', day_of_week: 'monday', start_time: '09:00', end_time: '10:00', effective_from: '', is_recurring: true }); loadData()
    } catch (e) { setToast((e as Error).message) }
  }
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this schedule?')) return
    try { await delete_schedule(id); setToast('Schedule deleted'); loadData() } catch (e) { setToast((e as Error).message) }
  }
  const openEdit = (s: Schedule) => {
    setEditing(s)
    setForm({ course_id: s.course_id, batch_id: s.batch_id, instructor_id: s.instructor_id, room_id: s.room_id, day_of_week: s.day_of_week, start_time: s.start_time, end_time: s.end_time, effective_from: s.effective_from, effective_to: s.effective_to, is_recurring: s.is_recurring })
    setShowModal(true)
  }
  const columns: Column<Schedule>[] = [
    { key: 'course_name', header: 'Course', render: v => v || '-' },
    { key: 'batch_name', header: 'Batch', render: v => v || '-' },
    { key: 'instructor_name', header: 'Instructor', render: v => v || '-' },
    { key: 'day_of_week', header: 'Day', render: v => String(v).charAt(0).toUpperCase() + String(v).slice(1) },
    { key: 'start_time', header: 'Time', render: (_, r) => `${r.start_time} - ${r.end_time}` },
    { key: 'room_name', header: 'Room', render: v => v || '-' },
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
        <div><h2 className="page-title">Schedules</h2><p className="page-subtitle">{total} total schedules</p></div>
        <button className="btn btn-primary" onClick={() => { setEditing(null); setForm({ course_id: courses[0]?.id || '', batch_id: batches[0]?.id || '', instructor_id: instructors[0]?.id || '', day_of_week: 'monday', start_time: '09:00', end_time: '10:00', effective_from: new Date().toISOString().split('T')[0], is_recurring: true }); setShowModal(true) }}>+ Add Schedule</button>
      </div>
      <div className="filters-bar">
        <select className="input" value={filters.day_of_week || ''} onChange={e => setFilters({ ...filters, day_of_week: e.target.value as ScheduleListParams['day_of_week'] || undefined, page: 1 })}>
          <option value="">All Days</option>
          {DAY_OF_WEEK_OPTIONS.map(d => <option key={d} value={d}>{d.charAt(0).toUpperCase() + d.slice(1)}</option>)}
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
      <DataTable data={schedules} columns={columns} loading={loading} emptyMessage="No schedules found" />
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
            <div className="modal-header"><h3 className="modal-title">{editing ? 'Edit Schedule' : 'Add Schedule'}</h3><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-row">
                <div className="input-group"><label className="input-label required">Course</label>
                  <select className="input" value={form.course_id} onChange={e => setForm({ ...form, course_id: e.target.value })}>
                    <option value="">Select Course</option>
                    {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="input-group"><label className="input-label required">Batch</label>
                  <select className="input" value={form.batch_id} onChange={e => setForm({ ...form, batch_id: e.target.value })}>
                    <option value="">Select Batch</option>
                    {batches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="input-group"><label className="input-label required">Instructor</label>
                  <select className="input" value={form.instructor_id} onChange={e => setForm({ ...form, instructor_id: e.target.value })}>
                    <option value="">Select Instructor</option>
                    {instructors.map(i => <option key={i.id} value={i.id}>{i.first_name} {i.last_name}</option>)}
                  </select>
                </div>
                <div className="input-group"><label className="input-label">Room</label>
                  <select className="input" value={form.room_id || ''} onChange={e => setForm({ ...form, room_id: e.target.value || undefined })}>
                    <option value="">Select Room</option>
                    {rooms.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="input-group"><label className="input-label required">Day</label>
                  <select className="input" value={form.day_of_week} onChange={e => setForm({ ...form, day_of_week: e.target.value as typeof form.day_of_week })}>
                    {DAY_OF_WEEK_OPTIONS.map(d => <option key={d} value={d}>{d.charAt(0).toUpperCase() + d.slice(1)}</option>)}
                  </select>
                </div>
                <div className="input-group"><label className="input-label required">Effective From</label><input className="input" type="date" value={form.effective_from} onChange={e => setForm({ ...form, effective_from: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="input-group"><label className="input-label required">Start Time</label><input className="input" type="time" value={form.start_time} onChange={e => setForm({ ...form, start_time: e.target.value })} /></div>
                <div className="input-group"><label className="input-label required">End Time</label><input className="input" type="time" value={form.end_time} onChange={e => setForm({ ...form, end_time: e.target.value })} /></div>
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
import { useState, useEffect } from 'react'
import { list_enrollments, create_enrollment, delete_enrollment, list_students, list_batches } from '../api-client'
import type { Enrollment, EnrollmentCreate, EnrollmentListParams, Student, Batch } from '../types'
import { ENROLLMENT_STATUS_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'
export default function EnrollmentsPage() {
  const [enrollments, setEnrollments] = useState<Enrollment[]>([])
  const [students, setStudents] = useState<Student[]>([])
  const [batches, setBatches] = useState<Batch[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<EnrollmentListParams>({ page: 1, page_size: 20 })
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [showModal, setShowModal] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [form, setForm] = useState<EnrollmentCreate>({ student_id: '', batch_id: '', enrollment_date: new Date().toISOString().split('T')[0] })
  const loadData = async () => {
    setLoading(true)
    try {
      const [enrRes, studRes, batchRes] = await Promise.all([list_enrollments(filters), list_students({ page_size: 100 }), list_batches({ page_size: 100 })])
      setEnrollments(enrRes.data)
      setTotal(enrRes.meta.total)
      setTotalPages(enrRes.meta.total_pages)
      setStudents(studRes.data)
      setBatches(batchRes.data)
    } catch (e) { setToast((e as Error).message) }
    finally { setLoading(false) }
  }
  useEffect(() => { loadData() }, [filters])
  const handleSubmit = async () => {
    try {
      await create_enrollment(form)
      setToast('Enrollment created')
      setShowModal(false)
      setForm({ student_id: '', batch_id: '', enrollment_date: new Date().toISOString().split('T')[0] })
      loadData()
    } catch (e) { setToast((e as Error).message) }
  }
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this enrollment?')) return
    try { await delete_enrollment(id); setToast('Enrollment deleted'); loadData() }
    catch (e) { setToast((e as Error).message) }
  }
  const columns: Column<Enrollment>[] = [
    { key: 'student_name', header: 'Student', render: v => v || '-' },
    { key: 'batch_name', header: 'Batch', render: v => v || '-' },
    { key: 'enrollment_date', header: 'Enrolled', render: v => v ? new Date(String(v)).toLocaleDateString() : '-' },
    { key: 'status', header: 'Status', render: v => <span className={`badge ${v === 'active' ? 'success' : 'secondary'}`}>{String(v)}</span> },
    { key: 'id', header: 'Actions', render: (_, r) => (
      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(r.id)}>Delete</button>
    )}
  ]
  return (
    <div>
      <div className="page-header">
        <div><h2 className="page-title">Enrollments</h2><p className="page-subtitle">{total} total enrollments</p></div>
        <button className="btn btn-primary" onClick={() => { setForm({ student_id: students[0]?.id || '', batch_id: batches[0]?.id || '', enrollment_date: new Date().toISOString().split('T')[0] }); setShowModal(true) }}>+ Add Enrollment</button>
      </div>
      <div className="filters-bar">
        <select className="input" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as EnrollmentListParams['status'] || undefined, page: 1 })}>
          <option value="">All Status</option>
          {ENROLLMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="input" value={filters.batch_id || ''} onChange={e => setFilters({ ...filters, batch_id: e.target.value || undefined, page: 1 })}>
          <option value="">All Batches</option>
          {batches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
      </div>
      <DataTable data={enrollments} columns={columns} loading={loading} emptyMessage="No enrollments found" />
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
            <div className="modal-header"><h3>Add Enrollment</h3><button className="btn btn-secondary" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Student *</label>
                <select className="input" value={form.student_id} onChange={e => setForm({ ...form, student_id: e.target.value })}>
                  <option value="">Select student</option>
                  {students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Batch *</label>
                <select className="input" value={form.batch_id} onChange={e => setForm({ ...form, batch_id: e.target.value })}>
                  <option value="">Select batch</option>
                  {batches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Enrollment Date *</label>
                <input className="input" type="date" value={form.enrollment_date} onChange={e => setForm({ ...form, enrollment_date: e.target.value })} />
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
import { useState, useEffect } from 'react'
import { list_leave_requests, create_leave_request, approve_leave_request, reject_leave_request, list_students } from '../api-client'
import type { LeaveRequest, LeaveRequestCreate, LeaveRequestListParams, Student } from '../types'
import { LEAVE_TYPE_OPTIONS, LEAVE_STATUS_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'
export default function LeaveRequestsPage() {
  const [requests, setRequests] = useState<LeaveRequest[]>([])
  const [students, setStudents] = useState<Student[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<LeaveRequestListParams>({ page: 1, page_size: 20 })
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [showModal, setShowModal] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [form, setForm] = useState<LeaveRequestCreate>({ student_id: '', leave_type: 'sick', start_date: '', end_date: '', reason: '' })
  const loadData = async () => {
    setLoading(true)
    try {
      const [reqRes, studRes] = await Promise.all([list_leave_requests(filters), list_students({ page_size: 100 })])
      setRequests(reqRes.data)
      setTotal(reqRes.meta.total)
      setTotalPages(reqRes.meta.total_pages)
      setStudents(studRes.data)
    } catch (e) { setToast((e as Error).message) }
    finally { setLoading(false) }
  }
  useEffect(() => { loadData() }, [filters])
  const handleSubmit = async () => {
    try {
      await create_leave_request(form)
      setToast('Leave request created')
      setShowModal(false)
      setForm({ student_id: '', leave_type: 'sick', start_date: '', end_date: '', reason: '' })
      loadData()
    } catch (e) { setToast((e as Error).message) }
  }
  const handleApprove = async (id: string) => {
    setActionLoading(id)
    try { await approve_leave_request(id, {}); setToast('Request approved'); loadData() }
    catch (e) { setToast((e as Error).message) }
    finally { setActionLoading(null) }
  }
  const handleReject = async (id: string) => {
    setActionLoading(id)
    try { await reject_leave_request(id, { reason: '' }); setToast('Request rejected'); loadData() }
    catch (e) { setToast((e as Error).message) }
    finally { setActionLoading(null) }
  }
  const columns: Column<LeaveRequest>[] = [
    { key: 'student_name', header: 'Student', render: v => v || '-' },
    { key: 'leave_type', header: 'Type' },
    { key: 'start_date', header: 'Start' },
    { key: 'end_date', header: 'End' },
    { key: 'status', header: 'Status', render: v => <span className={`badge ${v === 'approved' ? 'success' : v === 'rejected' ? 'danger' : 'warning'}`}>{String(v)}</span> },
    { key: 'id', header: 'Actions', render: (_, r) => r.status === 'pending' ? (
      <div className="table-actions">
        <button className="btn btn-success btn-sm" disabled={actionLoading === r.id} onClick={() => handleApprove(r.id)}>{actionLoading === r.id ? '...' : 'Approve'}</button>
        <button className="btn btn-danger btn-sm" disabled={actionLoading === r.id} onClick={() => handleReject(r.id)}>{actionLoading === r.id ? '...' : 'Reject'}</button>
      </div>
    ) : null }
  ]
  return (
    <div>
      <div className="page-header">
        <div><h2 className="page-title">Leave Requests</h2><p className="page-subtitle">{total} total requests</p></div>
        <button className="btn btn-primary" onClick={() => { setForm({ student_id: students[0]?.id || '', leave_type: 'sick', start_date: '', end_date: '', reason: '' }); setShowModal(true) }}>+ New Request</button>
      </div>
      <div className="filters-bar">
        <select className="input" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as LeaveRequestListParams['status'] || undefined, page: 1 })}>
          <option value="">All Status</option>
          {LEAVE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="input" value={filters.leave_type || ''} onChange={e => setFilters({ ...filters, leave_type: e.target.value as LeaveRequestListParams['leave_type'] || undefined, page: 1 })}>
          <option value="">All Types</option>
          {LEAVE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      <DataTable data={requests} columns={columns} loading={loading} emptyMessage="No leave requests found" />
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
            <div className="modal-header"><h3>New Leave Request</h3><button className="btn btn-secondary" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Student *</label>
                <select className="input" value={form.student_id} onChange={e => setForm({ ...form, student_id: e.target.value })}>
                  <option value="">Select student</option>
                  {students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Leave Type *</label>
                <select className="input" value={form.leave_type} onChange={e => setForm({ ...form, leave_type: e.target.value as LeaveRequestCreate['leave_type'] })}>
                  {LEAVE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Start Date *</label>
                <input className="input" type="date" value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">End Date *</label>
                <input className="input" type="date" value={form.end_date} onChange={e => setForm({ ...form, end_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Reason *</label>
                <textarea className="input" value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} rows={3} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>Submit</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  )
}
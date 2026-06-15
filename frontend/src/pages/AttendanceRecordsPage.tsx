import { useState, useEffect } from 'react'
import { list_attendance_records } from '../api-client'
import type { AttendanceRecord, AttendanceRecordListParams } from '../types'
import { ATTENDANCE_STATUS_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'
export default function AttendanceRecordsPage() {
  const [records, setRecords] = useState<AttendanceRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<AttendanceRecordListParams>({ page: 1, page_size: 20 })
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [toast, setToast] = useState<string | null>(null)
  const loadData = async () => {
    setLoading(true)
    try {
      const res = await list_attendance_records(filters)
      setRecords(res.data)
      setTotal(res.meta.total)
      setTotalPages(res.meta.total_pages)
    } catch (e) { setToast((e as Error).message) }
    finally { setLoading(false) }
  }
  useEffect(() => { loadData() }, [filters])
  const columns: Column<AttendanceRecord>[] = [
    { key: 'student_name', header: 'Student', render: v => v || '-' },
    { key: 'session_id', header: 'Session ID', render: v => v || '-' },
    { key: 'status', header: 'Status', render: v => <span className={`badge ${v === 'present' ? 'success' : v === 'absent' ? 'danger' : 'warning'}`}>{String(v)}</span> },
    { key: 'check_in_time', header: 'Check In', render: v => v || '-' },
    { key: 'check_out_time', header: 'Check Out', render: v => v || '-' }
  ]
  return (
    <div>
      <div className="page-header">
        <div><h2 className="page-title">Attendance Records</h2><p className="page-subtitle">{total} total records</p></div>
      </div>
      <div className="filters-bar">
        <input className="input" type="date" value={filters.date_from || ''} onChange={e => setFilters({ ...filters, date_from: e.target.value || undefined, page: 1 })} placeholder="From" />
        <input className="input" type="date" value={filters.date_to || ''} onChange={e => setFilters({ ...filters, date_to: e.target.value || undefined, page: 1 })} placeholder="To" />
        <select className="input" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as AttendanceRecordListParams['status'] || undefined, page: 1 })}>
          <option value="">All Status</option>
          {ATTENDANCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <DataTable data={records} columns={columns} loading={loading} emptyMessage="No records found" />
      {totalPages > 1 && (
        <div className="pagination">
          <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
          <span>Page {filters.page} of {totalPages}</span>
          <button className="btn btn-secondary" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  )
}
import { useState, useEffect } from 'react'
import { list_notifications } from '../api-client'
import type { Notification, NotificationListParams } from '../types'
import DataTable, { Column } from '../components/DataTable'
export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<NotificationListParams>({ page: 1, page_size: 20 })
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [toast, setToast] = useState<string | null>(null)
  const loadData = async () => {
    setLoading(true)
    try {
      const res = await list_notifications(filters)
      setNotifications(res.data)
      setTotal(res.meta.total)
      setTotalPages(res.meta.total_pages)
    } catch (e) { setToast((e as Error).message) }
    finally { setLoading(false) }
  }
  useEffect(() => { loadData() }, [filters])
  const columns: Column<Notification>[] = [
    { key: 'title', header: 'Title' },
    { key: 'message', header: 'Message' },
    { key: 'created_at', header: 'Date', render: v => new Date(String(v)).toLocaleString() },
    { key: 'notification_type', header: 'Type' },
    { key: 'id', header: 'ID' }
  ]
  return (
    <div>
      <div className="page-header">
        <div><h2 className="page-title">Notifications</h2><p className="page-subtitle">{total} total notifications</p></div>
      </div>
      <div className="filters-bar">
        <select className="input" value={filters.notification_type || ''} onChange={e => setFilters({ ...filters, notification_type: e.target.value as NotificationListParams['notification_type'] || undefined, page: 1 })}>
          <option value="">All Types</option>
        </select>
      </div>
      <DataTable data={notifications} columns={columns} loading={loading} emptyMessage="No notifications found" />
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
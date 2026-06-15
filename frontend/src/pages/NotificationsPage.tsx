import { useState, useEffect } from 'react'
import { list_notifications, mark_notification_read } from '../api-client'
import type { NotificationResponse, NotificationListParams } from '../types'
import DataTable from '../components/DataTable'
import type { Column } from '../components/DataTable'
export default function NotificationsPage() {
  const [data, setData] = useState<NotificationResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<NotificationListParams>({})
  const loadData = async () => {
    setLoading(true)
    try {
      const res = await list_notifications(filters)
      setData(res.items || [])
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => { loadData() }, [filters])
  const handleMarkRead = async (id: string) => {
    try {
      await mark_notification_read(id)
      loadData()
    } catch (e) {
      setError((e as Error).message)
    }
  }
  const columns: Column<NotificationResponse>[] = [
    { key: 'id', header: 'ID' },
    { key: 'type', header: 'Type' },
    { key: 'content', header: 'Content' },
    { key: 'read_status', header: 'Read', render: v => v ? 'Yes' : 'No' },
    { key: 'created_at', header: 'Date', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <button className="btn btn-sm" onClick={() => handleMarkRead(row.id)} disabled={row.read_status}>Mark Read</button>
    )}
  ]
  return (
    <div className="page">
      <div className="page-header">
        <h1>Notifications</h1>
      </div>
      <div className="filters">
        <select onChange={e => setFilters({ ...filters, type: (e.target.value || undefined) as NotificationListParams['type'] })}>
          <option value="">All Types</option>
          <option value="payment_due">Payment Due</option>
          <option value="payment_received">Payment Received</option>
          <option value="loan_approved">Loan Approved</option>
          <option value="loan_disbursed">Loan Disbursed</option>
          <option value="document_required">Document Required</option>
          <option value="general">General</option>
        </select>
      </div>
      {loading && <div className="loading">Loading...</div>}
      {error && <div className="error">{error}</div>}
      {!loading && !error && data.length === 0 && <div className="empty">No notifications found.</div>}
      {!loading && !error && data.length > 0 && <DataTable data={data} columns={columns} />}
    </div>
  )
}
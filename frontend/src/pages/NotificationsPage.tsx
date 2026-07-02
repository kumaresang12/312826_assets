import { useState, useEffect } from 'react'
import { get_notifications } from '../api-client'
import DataTable from '../components/DataTable'
import type { NotificationResponse, NotificationListParams } from '../types'
import { NOTIFICATION_TYPE_OPTIONS, NOTIFICATION_STATUS_OPTIONS } from '../types'
import type { Column } from '../components/DataTable'

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<NotificationListParams>({})

  useEffect(() => {
    loadNotifications()
  }, [filters])

  const loadNotifications = async () => {
    try {
      setLoading(true)
      const data = await get_notifications(filters)
      setNotifications(data.items)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const getTypeBadge = (type: string) => {
    switch (type) {
      case 'sms':
        return <span className="badge badge-info">SMS</span>
      case 'email':
        return <span className="badge badge-success">Email</span>
      case 'push':
        return <span className="badge badge-warning">Push</span>
      case 'voice':
        return <span className="badge badge-error">Voice</span>
      default:
        return <span className="badge badge-gray">{type}</span>
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <span className="badge badge-warning">Pending</span>
      case 'sent':
        return <span className="badge badge-info">Sent</span>
      case 'delivered':
        return <span className="badge badge-success">Delivered</span>
      case 'failed':
        return <span className="badge badge-error">Failed</span>
      default:
        return <span className="badge badge-gray">{status}</span>
    }
  }

  const columns: Column<NotificationResponse>[] = [
    { 
      key: 'created_at', 
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleString()
    },
    { key: 'student_name', header: 'Student' },
    { 
      key: 'type', 
      header: 'Type',
      render: (value) => getTypeBadge(String(value))
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => getStatusBadge(String(value))
    },
    { 
      key: 'message', 
      header: 'Message',
      render: (value) => {
        const text = String(value)
        return text.length > 50 ? text.substring(0, 50) + '...' : text
      }
    },
    { 
      key: 'recipient', 
      header: 'Recipient',
      render: (value) => value || '-'
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Notifications</h1>
        <p className="page-subtitle">View notification delivery status and history</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select
            className="select"
            value={filters.type || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, type: e.target.value as any || undefined }))}
          >
            <option value="">All Types</option>
            {NOTIFICATION_TYPE_OPTIONS.map(type => (
              <option key={type} value={type} style={{ textTransform: 'capitalize' }}>
                {type}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as any || undefined }))}
          >
            <option value="">All Statuses</option>
            {NOTIFICATION_STATUS_OPTIONS.map(status => (
              <option key={status} value={status} style={{ textTransform: 'capitalize' }}>
                {status}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="toast toast-error">
          <strong>Error:</strong> {error}
        </div>
      )}

      <DataTable
        data={notifications}
        columns={columns}
        loading={loading}
        emptyMessage="No notifications found"
      />
    </div>
  )
}
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable from '../components/DataTable'
import type { Column } from '../components/DataTable'
import { get_notifications, retry_notification } from '../api-client'
import type { NotificationResponse, NotificationListParams } from '../types'
import { NOTIFICATION_TYPE_OPTIONS, NOTIFICATION_STATUS_OPTIONS, CHANNEL_OPTIONS } from '../types'

export default function NotificationsPage() {
  const navigate = useNavigate()
  const [notifications, setNotifications] = useState<NotificationResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [retryingId, setRetryingId] = useState<string | null>(null)
  const [filters, setFilters] = useState<NotificationListParams>({
    page: 1,
    page_size: 25,
    sort_by: 'created_at',
    order: 'desc'
  })

  const loadNotifications = async (params: NotificationListParams) => {
    setLoading(true)
    try {
      const response = await get_notifications(params)
      setNotifications(response.data)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadNotifications(filters)
  }, [filters])

  const handleRetry = async (id: string) => {
    setRetryingId(id)
    try {
      const updated = await retry_notification(id)
      setNotifications(prev => prev.map(n => n.id === id ? updated : n))
      setToast('Notification retry initiated')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setRetryingId(null)
    }
  }

  const handleCustomerEmailClick = (email: string) => {
    navigate(`/customers?search=${encodeURIComponent(email)}`)
  }

  const columns: Column<NotificationResponse>[] = [
    {
      key: 'customer_email',
      header: 'Customer Email',
      render: (value) => (
        <button
          className="btn btn-sm btn-secondary"
          onClick={() => handleCustomerEmailClick(String(value))}
          style={{ textAlign: 'left', padding: '0.25rem 0.5rem' }}
        >
          {String(value)}
        </button>
      )
    },
    {
      key: 'notification_type',
      header: 'Type',
      render: (value) => (
        <span style={{ textTransform: 'capitalize' }}>
          {String(value).replace(/_/g, ' ')}
        </span>
      )
    },
    {
      key: 'channel',
      header: 'Channel',
      render: (value) => (
        <span style={{ textTransform: 'uppercase' }}>{String(value)}</span>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'sent_at',
      header: 'Sent At',
      render: (value) => value ? new Date(String(value)).toLocaleString() : '-'
    },
    {
      key: 'retry_count',
      header: 'Retries',
      render: (value) => String(value)
    },
    {
      key: 'error_message',
      header: 'Error',
      render: (value) => (
        <span style={{ 
          color: value ? 'var(--error)' : 'var(--text-muted)',
          fontSize: '0.75rem',
          maxWidth: '200px',
          display: 'block',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap'
        }}>
          {value ? String(value) : '-'}
        </span>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          {row.status === 'failed' && (
            <button 
              className="btn btn-sm"
              disabled={retryingId === row.id}
              onClick={() => handleRetry(row.id)}
            >
              {retryingId === row.id ? 'Retrying...' : 'Retry'}
            </button>
          )}
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Notifications</h1>
        <button className="btn btn-secondary" onClick={() => loadNotifications(filters)}>
          Refresh
        </button>
      </div>

      <div className="filters">
        <div className="filters-grid">
          <div className="form-group">
            <label className="form-label">Customer Email</label>
            <input
              type="text"
              className="form-input"
              placeholder="Search by customer email..."
              value={filters.customer_id || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, customer_id: e.target.value }))}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Notification Type</label>
            <select
              className="form-select"
              value={filters.notification_type || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, notification_type: e.target.value as any }))}
            >
              <option value="">All Types</option>
              {NOTIFICATION_TYPE_OPTIONS.map(type => (
                <option key={type} value={type}>
                  {type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              className="form-select"
              value={filters.status || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as any }))}
            >
              <option value="">All Status</option>
              {NOTIFICATION_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Channel</label>
            <select
              className="form-select"
              value={filters.channel || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, channel: e.target.value as any }))}
            >
              <option value="">All Channels</option>
              {CHANNEL_OPTIONS.map(channel => (
                <option key={channel} value={channel}>{channel.toUpperCase()}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <DataTable
        data={notifications}
        columns={columns}
        loading={loading}
        emptyMessage="No notifications found"
      />

      {toast && (
        <div className={`toast ${toast.includes('success') || toast.includes('initiated') ? 'toast-success' : 'toast-error'}`}>
          {toast}
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  )
}
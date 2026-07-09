import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_notifications } from '../api-client'
import type { NotificationResponse, NotificationListParams } from '../types'
import { NOTIFICATION_TYPE_OPTIONS, NOTIFICATION_STATUS_OPTIONS } from '../types'

export default function NotificationsPage() {
  const navigate = useNavigate()
  const [notifications, setNotifications] = useState<NotificationResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<NotificationListParams>({})

  const loadNotifications = async (params: NotificationListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_notifications(params)
      setNotifications(response.data)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadNotifications(filters)
  }, [filters])

  const handleFilterChange = (key: keyof NotificationListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === '' ? undefined : value
    }))
  }

  const getStatusClass = (status: string) => {
    const statusMap: Record<string, string> = {
      'PENDING': 'status-pending',
      'SENT': 'status-authorized',
      'DELIVERED': 'status-completed',
      'FAILED': 'status-failed'
    }
    return statusMap[status] || ''
  }

  const getTypeIcon = (type: string) => {
    const iconMap: Record<string, string> = {
      'EMAIL': '✉️',
      'SMS': '📱',
      'PUSH': '🔔'
    }
    return iconMap[type] || '📄'
  }

  const columns: Column<NotificationResponse>[] = [
    {
      key: 'type',
      header: 'Type',
      render: (value) => (
        <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {getTypeIcon(String(value))} {String(value)}
        </span>
      )
    },
    { key: 'recipient', header: 'Recipient' },
    { key: 'subject', header: 'Subject' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill ${getStatusClass(String(value))}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'sent_at',
      header: 'Sent At',
      render: (value) => value ? new Date(String(value)).toLocaleString() : 'Not sent'
    },
    {
      key: 'order_id',
      header: 'Order',
      render: (value) => (
        <button 
          className="btn btn-secondary btn-sm"
          onClick={() => navigate(`/orders/${String(value)}`)}
        >
          View Order
        </button>
      )
    }
  ]

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Notifications</h1>
        <p className="page-description">Track notification delivery status and history</p>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Notification History</h2>
          <button className="btn btn-secondary btn-sm" onClick={() => loadNotifications(filters)}>
            ↻ Refresh
          </button>
        </div>
        
        <div className="card-content">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Type</label>
              <select 
                className="filter-input"
                value={filters.type || ''}
                onChange={(e) => handleFilterChange('type', e.target.value)}
              >
                <option value="">All Types</option>
                {NOTIFICATION_TYPE_OPTIONS.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select 
                className="filter-input"
                value={filters.status || ''}
                onChange={(e) => handleFilterChange('status', e.target.value)}
              >
                <option value="">All Statuses</option>
                {NOTIFICATION_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Order ID</label>
              <input
                type="text"
                className="filter-input"
                value={filters.order_id || ''}
                onChange={(e) => handleFilterChange('order_id', e.target.value)}
                placeholder="Search by order ID..."
              />
            </div>
          </div>

          <DataTable
            data={notifications}
            columns={columns}
            loading={loading}
            emptyMessage="No notifications found"
          />
        </div>
      </div>
    </>
  )
}
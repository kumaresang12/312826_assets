import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_notifications, mark_notification_read } from '../api-client'
import DataTable from '../components/DataTable'
import type { NotificationResponse, NotificationListParams } from '../types'
import { NOTIFICATION_TYPE_OPTIONS } from '../types'

export default function NotificationsPage() {
  const navigate = useNavigate()
  const [notifications, setNotifications] = useState<NotificationResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<NotificationListParams>({})
  const [selectedTypes, setSelectedTypes] = useState<string[]>([])
  const [total, setTotal] = useState(0)
  const [toast, setToast] = useState<string | null>(null)
  const [markingRead, setMarkingRead] = useState<string | null>(null)

  useEffect(() => {
    loadNotifications()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadNotifications = async () => {
    try {
      setLoading(true)
      const filterParams = { ...filters }
      if (selectedTypes.length > 0) {
        filterParams.employee_id = selectedTypes.join(',')
      }
      const data = await get_notifications(filterParams)
      setNotifications(data.notifications)
      setTotal(data.total)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleFilterChange = (key: keyof NotificationListParams, value: string | number | boolean | undefined) => {
    setFilters(prev => ({ ...prev, [key]: value === '' ? undefined : value }))
  }

  const handleTypeToggle = (type: string) => {
    setSelectedTypes(prev => 
      prev.includes(type) 
        ? prev.filter(t => t !== type)
        : [...prev, type]
    )
  }

  const handleMarkRead = async (notificationId: string) => {
    try {
      setMarkingRead(notificationId)
      await mark_notification_read(notificationId)
      setNotifications(prev => prev.map(n => 
        n.id === notificationId ? { ...n, is_read: true } : n
      ))
      setToast('Notification marked as read')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setMarkingRead(null)
    }
  }

  const handleMarkAllRead = async () => {
    const unreadNotifications = notifications.filter(n => !n.is_read)
    try {
      await Promise.all(unreadNotifications.map(n => mark_notification_read(n.id)))
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })))
      setToast(`${unreadNotifications.length} notifications marked as read`)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleNotificationClick = (notification: NotificationResponse) => {
    if (notification.related_request_id) {
      navigate(`/requests/${notification.related_request_id}`)
    }
  }

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'leave_request_submitted': return '📝'
      case 'leave_request_approved': return '✅'
      case 'leave_request_denied': return '❌'
      case 'leave_balance_low': return '⚠️'
      case 'manager_approval_required': return '👔'
      default: return '🔔'
    }
  }

  const columns = [
    {
      key: 'type' as keyof NotificationResponse,
      header: 'Type',
      render: (value: NotificationResponse[keyof NotificationResponse]) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span>{getNotificationIcon(String(value))}</span>
          <span style={{ 
            fontSize: '0.75rem',
            padding: '0.25rem 0.5rem',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--bg-accent)',
            textTransform: 'capitalize'
          }}>
            {String(value).replace(/_/g, ' ')}
          </span>
        </div>
      )
    },
    {
      key: 'title' as keyof NotificationResponse,
      header: 'Title',
      render: (value: NotificationResponse[keyof NotificationResponse], row: NotificationResponse) => (
        <button
          className="btn btn-secondary btn-sm"
          onClick={() => handleNotificationClick(row)}
          style={{ 
            textAlign: 'left', 
            fontWeight: row.is_read ? 'normal' : 'bold',
            color: row.is_read ? 'var(--text-secondary)' : 'var(--text-primary)'
          }}
        >
          {String(value)}
        </button>
      )
    },
    {
      key: 'message' as keyof NotificationResponse,
      header: 'Message',
      render: (value: NotificationResponse[keyof NotificationResponse]) => (
        <span style={{ 
          display: 'block',
          maxWidth: '300px',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap'
        }}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'created_at' as keyof NotificationResponse,
      header: 'Created',
      render: (value: NotificationResponse[keyof NotificationResponse]) => 
        new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'is_read' as keyof NotificationResponse,
      header: 'Status',
      render: (value: NotificationResponse[keyof NotificationResponse]) => (
        <span className={`status-badge ${value ? 'status-approved' : 'status-submitted'}`}>
          {value ? 'Read' : 'Unread'}
        </span>
      )
    },
    {
      key: 'id' as keyof NotificationResponse,
      header: 'Actions',
      render: (_: NotificationResponse[keyof NotificationResponse], row: NotificationResponse) => (
        <div className="actions">
          {!row.is_read && (
            <button
              className="btn btn-primary btn-sm"
              onClick={() => handleMarkRead(row.id)}
              disabled={markingRead === row.id}
            >
              {markingRead === row.id ? 'Marking...' : 'Mark Read'}
            </button>
          )}
          {row.related_request_id && (
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => navigate(`/requests/${row.related_request_id}`)}
            >
              View Request
            </button>
          )}
        </div>
      )
    }
  ]

  const unreadCount = notifications.filter(n => !n.is_read).length

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">
          Notifications
          {unreadCount > 0 && (
            <span style={{ 
              marginLeft: '0.5rem',
              padding: '0.25rem 0.5rem',
              fontSize: '0.875rem',
              background: 'var(--error)',
              color: 'white',
              borderRadius: 'var(--radius-sm)'
            }}>
              {unreadCount} unread
            </span>
          )}
        </h1>
        {unreadCount > 0 && (
          <button className="btn btn-primary" onClick={handleMarkAllRead}>
            Mark All Read
          </button>
        )}
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Notification Types</label>
          <div className="checkbox-group">
            {NOTIFICATION_TYPE_OPTIONS.map(type => (
              <div key={type} className="checkbox-item">
                <input
                  type="checkbox"
                  id={`type-${type}`}
                  checked={selectedTypes.includes(type)}
                  onChange={() => handleTypeToggle(type)}
                />
                <label htmlFor={`type-${type}`}>
                  {getNotificationIcon(type)} {type.replace(/_/g, ' ')}
                </label>
              </div>
            ))}
          </div>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.read === undefined ? '' : filters.read ? 'read' : 'unread'}
            onChange={(e) => handleFilterChange('read', e.target.value === '' ? undefined : e.target.value === 'read')}
          >
            <option value="">All</option>
            <option value="read">Read</option>
            <option value="unread">Unread</option>
          </select>
        </div>
        <button className="btn btn-secondary" onClick={() => {
          setFilters({})
          setSelectedTypes([])
        }}>
          Clear Filters
        </button>
      </div>

      {error && (
        <div className="card">
          <div className="card-content">
            <p style={{ color: 'var(--error)' }}>Error: {error}</p>
          </div>
        </div>
      )}

      <DataTable
        data={notifications}
        columns={columns}
        loading={loading}
        emptyMessage="No notifications found"
      />

      {total > 0 && (
        <div className="card" style={{ marginTop: '1rem' }}>
          <div className="card-content">
            <p>Showing {notifications.length} of {total} notifications</p>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}
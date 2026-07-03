import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_notifications, create_notification, update_notification, get_students } from '../api-client'
import type { NotificationResponse, NotificationListParams, NotificationCreateRequest, NotificationUpdateRequest, StudentResponse } from '../types'
import { NOTIFICATION_STATUS_OPTIONS, NOTIFICATION_CHANNEL_OPTIONS, NOTIFICATION_PRIORITY_OPTIONS } from '../types'

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationResponse[]>([])
  const [students, setStudents] = useState<StudentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<NotificationListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [createForm, setCreateForm] = useState<NotificationCreateRequest>({
    student_id: '',
    title: '',
    message: '',
    channel: 'email',
    priority: 'medium'
  })
  const [submitting, setSubmitting] = useState(false)
  const [updating, setUpdating] = useState<string | null>(null)

  const loadNotifications = async (params: NotificationListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_notifications(params)
      setNotifications(response.items)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadStudents = async () => {
    try {
      const response = await get_students()
      setStudents(response.items)
    } catch (err) {
      console.error('Failed to load students:', err)
    }
  }

  useEffect(() => {
    loadNotifications(filters)
  }, [filters])

  useEffect(() => {
    loadStudents()
  }, [])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const newNotification = await create_notification(createForm)
      setNotifications(prev => [newNotification, ...prev])
      setShowCreateModal(false)
      setCreateForm({
        student_id: '',
        title: '',
        message: '',
        channel: 'email',
        priority: 'medium'
      })
      setToast('Notification sent successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleMarkAsRead = async (id: string) => {
    setUpdating(id)
    try {
      const updatedNotification = await update_notification(id, { status: 'read' })
      setNotifications(prev => prev.map(n => n.id === updatedNotification.id ? updatedNotification : n))
      setToast('Notification marked as read')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setUpdating(null)
    }
  }

  const handleArchive = async (id: string) => {
    setUpdating(id)
    try {
      const updatedNotification = await update_notification(id, { status: 'archived' })
      setNotifications(prev => prev.filter(n => n.id !== id))
      setToast('Notification archived')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setUpdating(null)
    }
  }

  const handleMarkAllRead = async () => {
    const unreadNotifications = notifications.filter(n => n.status === 'unread')
    if (!unreadNotifications.length) return
    
    try {
      await Promise.all(
        unreadNotifications.map(n => update_notification(n.id, { status: 'read' }))
      )
      setNotifications(prev => prev.map(n => 
        n.status === 'unread' ? { ...n, status: 'read' as any } : n
      ))
      setToast(`${unreadNotifications.length} notifications marked as read`)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const formatDate = (dateStr: string) => {
    return dateStr ? new Date(dateStr).toLocaleDateString() : '-'
  }

  const renderStatus = (status: string) => {
    return (
      <span className={`status-badge status-${status}`}>
        {status.replace('_', ' ')}
      </span>
    )
  }

  const renderPriority = (priority: string) => {
    return (
      <span className={`priority-badge priority-${priority}`}>
        {priority}
      </span>
    )
  }

  const getStudentName = (studentId: string) => {
    const student = students.find(s => s.id === studentId)
    return student ? `${student.first_name} ${student.last_name}` : studentId
  }

  const columns: Column<NotificationResponse>[] = [
    { key: 'title', header: 'Title' },
    { 
      key: 'channel', 
      header: 'Channel',
      render: (value) => String(value).replace('_', ' ')
    },
    { 
      key: 'priority', 
      header: 'Priority',
      render: (value) => renderPriority(String(value))
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => renderStatus(String(value))
    },
    { 
      key: 'sent_at', 
      header: 'Sent',
      render: (value) => formatDate(String(value))
    },
    { 
      key: 'student_id', 
      header: 'Student',
      render: (value) => getStudentName(String(value))
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          {row.status === 'unread' && (
            <button 
              className="btn btn-secondary btn-sm"
              onClick={() => handleMarkAsRead(row.id)}
              disabled={updating === row.id}
            >
              {updating === row.id ? 'Marking...' : 'Mark Read'}
            </button>
          )}
          <button 
            className="btn btn-secondary btn-sm"
            onClick={() => handleArchive(row.id)}
            disabled={updating === row.id}
          >
            {updating === row.id ? 'Archiving...' : 'Archive'}
          </button>
        </div>
      )
    }
  ]

  const unreadCount = notifications.filter(n => n.status === 'unread').length

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Notifications</h1>
        <p className="page-description">Manage student communications and alerts</p>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="filters">
        <div className="filters-row">
          <div className="filter-group">
            <label className="filter-label">Student</label>
            <select
              className="filter-select"
              value={filters.student_id || ''}
              onChange={(e) => setFilters(prev => ({ 
                ...prev, 
                student_id: e.target.value || undefined 
              }))}
            >
              <option value="">All Students</option>
              {students.map(student => (
                <option key={student.id} value={student.id}>
                  {student.first_name} {student.last_name}
                </option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select
              className="filter-select"
              value={filters.status || ''}
              onChange={(e) => setFilters(prev => ({ 
                ...prev, 
                status: e.target.value ? e.target.value as any : undefined 
              }))}
            >
              <option value="">All Statuses</option>
              {NOTIFICATION_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status.replace('_', ' ')}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Channel</label>
            <select
              className="filter-select"
              multiple
              value={filters.channel || []}
              onChange={(e) => {
                const values = Array.from(e.target.selectedOptions, option => option.value as any)
                setFilters(prev => ({ ...prev, channel: values.length ? values : undefined }))
              }}
            >
              {NOTIFICATION_CHANNEL_OPTIONS.map(channel => (
                <option key={channel} value={channel}>{channel.replace('_', ' ')}</option>
              ))}
            </select>
          </div>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => loadNotifications(filters)}
          >
            Refresh
          </button>
          {unreadCount > 0 && (
            <button
              className="btn btn-secondary btn-sm"
              onClick={handleMarkAllRead}
            >
              Mark All Read ({unreadCount})
            </button>
          )}
        </div>
      </div>

      <DataTable
        data={notifications}
        columns={columns}
        title="Notifications"
        loading={loading}
        actions={
          <button 
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + Send Notification
          </button>
        }
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Send Notification</h2>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Student *</label>
                  <select
                    className="form-select"
                    value={createForm.student_id}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, student_id: e.target.value }))}
                    required
                  >
                    <option value="">Select student</option>
                    {students.map(student => (
                      <option key={student.id} value={student.id}>
                        {student.first_name} {student.last_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Title *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.title}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, title: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Message *</label>
                  <textarea
                    className="form-textarea"
                    value={createForm.message}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, message: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Channel *</label>
                  <select
                    className="form-select"
                    value={createForm.channel}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, channel: e.target.value as any }))}
                    required
                  >
                    {NOTIFICATION_CHANNEL_OPTIONS.map(channel => (
                      <option key={channel} value={channel}>{channel.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select
                    className="form-select"
                    value={createForm.priority}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, priority: e.target.value as any }))}
                  >
                    {NOTIFICATION_PRIORITY_OPTIONS.map(priority => (
                      <option key={priority} value={priority}>{priority}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Sending...' : 'Send Notification'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast" onClick={() => setToast(null)}>
          {toast}
        </div>
      )}
    </div>
  )
}
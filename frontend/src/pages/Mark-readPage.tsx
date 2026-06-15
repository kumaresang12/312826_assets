import { useParams, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { get_notification, mark_notification_read } from '../api-client'
import type { NotificationResponse } from '../types'
export default function MarkReadPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [notification, setNotification] = useState<NotificationResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [marking, setMarking] = useState(false)
  useEffect(() => {
    const load = async () => {
      if (!id) return
      try {
        const data = await get_notification(id)
        setNotification(data)
      } catch (e) {
        setError((e as Error).message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [id])
  const handleMarkRead = async () => {
    if (!id) return
    setMarking(true)
    try {
      await mark_notification_read(id)
      navigate('/notifications')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setMarking(false)
    }
  }
  if (loading) return <div className="loading">Loading...</div>
  if (error) return <div className="error">{error}</div>
  if (!notification) return <div className="error">Notification not found</div>
  return (
    <div className="page">
      <div className="page-header">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
        <h1>Notification Details</h1>
      </div>
      <div className="card">
        <h2>{notification.type}</h2>
        <p>{notification.content}</p>
        <p><strong>Type:</strong> {notification.type}</p>
        <p><strong>Status:</strong> {notification.read_status ? 'Read' : 'Unread'}</p>
        {!notification.read_status && (
          <button className="btn btn-primary" onClick={handleMarkRead} disabled={marking}>
            {marking ? 'Marking...' : 'Mark as Read'}
          </button>
        )}
      </div>
    </div>
  )
}
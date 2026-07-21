import { useState } from 'react'
import { retry_notification } from '../api-client'

export default function RetryPage() {
  const [notificationId, setNotificationId] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!notificationId.trim()) return

    setLoading(true)
    try {
      await retry_notification(notificationId.trim())
      setMessage('Notification retry initiated successfully')
      setSuccess(true)
      setNotificationId('')
    } catch (error) {
      setMessage((error as Error).message)
      setSuccess(false)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Retry Notification</h1>
      </div>

      <div className="card" style={{ maxWidth: '500px', margin: '0 auto' }}>
        <div className="card-header">
          <h2 className="card-title">Retry Failed Notification</h2>
        </div>
        <div className="card-content">
          <p style={{ marginBottom: '1.5rem', color: 'var(--text-muted)' }}>
            Enter the notification ID to retry a failed notification delivery.
          </p>
          
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Notification ID</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={notificationId}
                  onChange={(e) => setNotificationId(e.target.value)}
                  placeholder="Enter notification ID (UUID)"
                />
              </div>
              <button 
                type="submit" 
                className="btn"
                disabled={loading || !notificationId.trim()}
              >
                {loading ? 'Retrying...' : 'Retry Notification'}
              </button>
            </div>
          </form>

          {message && (
            <div 
              className={`toast ${success ? 'toast-success' : 'toast-error'}`}
              style={{ position: 'relative', margin: '1rem 0', top: 'auto', right: 'auto' }}
            >
              {message}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
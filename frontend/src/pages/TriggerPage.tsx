import { useState, useEffect } from 'react'
import { get_sync_status, trigger_sync } from '../api-client'
import type { SyncStatus } from '../types'

function TriggerPage() {
  const [syncStatus, setSyncStatus] = useState<SyncStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [triggering, setTriggering] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const loadStatus = async () => {
    try {
      const status = await get_sync_status()
      setSyncStatus(status)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadStatus()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleTriggerSync = async () => {
    setTriggering(true)
    try {
      const response = await trigger_sync()
      setToast(response.message)
      setTimeout(loadStatus, 1000)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setTriggering(false)
    }
  }

  const handleRefresh = () => {
    setLoading(true)
    loadStatus()
  }

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Never'
    return new Date(dateString).toLocaleString()
  }

  if (loading) {
    return (
      <div className="page-content">
        <div className="empty-state">
          <div className="loading-spinner"></div>
          <p>Loading sync status...</p>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Shopify Sync</h1>
        <div className="actions">
          <button className="btn btn-secondary" onClick={handleRefresh}>
            ↻ Refresh
          </button>
          <button 
            className="btn btn-primary" 
            onClick={handleTriggerSync}
            disabled={triggering || syncStatus?.sync_status === 'running'}
          >
            {triggering ? 'Triggering...' : 'Trigger Sync'}
          </button>
        </div>
      </div>

      {syncStatus && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Sync Status</h3>
          </div>
          <div className="card-body">
            <div className="form-grid form-grid-2">
              <div className="form-group">
                <label className="form-label">Current Status</label>
                <span className={`status-pill status-${syncStatus.sync_status}`}>
                  {syncStatus.sync_status}
                </span>
              </div>
              <div className="form-group">
                <label className="form-label">Last Sync</label>
                <span>{formatDate(syncStatus.last_sync)}</span>
              </div>
              <div className="form-group">
                <label className="form-label">Next Scheduled Sync</label>
                <span>{formatDate(syncStatus.next_scheduled_sync)}</span>
              </div>
              <div className="form-group">
                <label className="form-label">Products Synced</label>
                <span>{syncStatus.products_synced}</span>
              </div>
              <div className="form-group">
                <label className="form-label">Errors Count</label>
                <span className={syncStatus.errors_count > 0 ? 'status-pill status-error' : ''}>
                  {syncStatus.errors_count}
                </span>
              </div>
              {syncStatus.last_error && (
                <div className="form-group" style={{gridColumn: '1 / -1'}}>
                  <label className="form-label">Last Error</label>
                  <div className="status-pill status-error">
                    {syncStatus.last_error}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('success') || toast.includes('queued') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}

export default TriggerPage
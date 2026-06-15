import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_data_source, update_data_source, delete_data_source, test_data_source_connection, sync_data_source } from '../api-client'
import type { DataSourceResponse, DataSourceUpdate } from '../types'
import { DATA_SOURCE_TYPE_OPTIONS, DATA_SOURCE_STATUS_OPTIONS } from '../types'
export default function DataSourceDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [source, setSource] = useState<DataSourceResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editModal, setEditModal] = useState(false)
  const [form, setForm] = useState<DataSourceUpdate>({})
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  useEffect(() => {
    if (!id) return
    const load = async () => {
      setLoading(true)
      try {
        const data = await get_data_source(id)
        setSource(data)
        setForm({ name: data.name, description: data.description ?? undefined })
      } catch (e) { setError((e as Error).message) }
      finally { setLoading(false) }
    }
    load()
  }, [id])
  const handleSave = async () => {
    if (!id) return
    setSaving(true)
    try {
      const updated = await update_data_source(id, form)
      setSource(updated)
      setEditModal(false)
      setToast('Data source updated')
    } catch (e) { setToast((e as Error).message) }
    finally { setSaving(false) }
  }
  const handleDelete = async () => {
    if (!id || !window.confirm('Delete this data source?')) return
    try {
      await delete_data_source(id)
      navigate('/data-sources')
    } catch (e) { setError((e as Error).message) }
  }
  const handleTest = async () => {
    if (!id) return
    setTesting(true)
    try {
      const res = await test_data_source_connection(id)
      setToast(res.success ? 'Connection successful' : `Failed: ${res.message || 'Unknown error'}`)
    } catch (e) { setToast((e as Error).message) }
    finally { setTesting(false) }
  }
  const handleSync = async () => {
    if (!id) return
    setSyncing(true)
    try {
      const res = await sync_data_source(id)
      setToast(res.success ? `Sync completed` : `Sync failed: ${res.message || 'Unknown error'}`)
      const data = await get_data_source(id)
      setSource(data)
    } catch (e) { setToast((e as Error).message) }
    finally { setSyncing(false) }
  }
  if (loading) return <div className="loading">Loading...</div>
  if (error) return <div className="error-message">{error}</div>
  if (!source) return <div className="empty-state">Data source not found</div>
  return (
    <div className="page">
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
      <div className="page-header">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
        <h1>{source.name}</h1>
        <div className="actions">
          <button className="btn" onClick={handleTest} disabled={testing}>{testing ? 'Testing...' : 'Test Connection'}</button>
          <button className="btn btn-success" onClick={handleSync} disabled={syncing}>{syncing ? 'Syncing...' : 'Sync'}</button>
          <button className="btn btn-primary" onClick={() => setEditModal(true)}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-card">
          <h3>Details</h3>
          <p><strong>ID:</strong> {source.id}</p>
          <p><strong>Type:</strong> {source.source_type}</p>
          <p><strong>Status:</strong> <span className={`status-badge status-${source.status}`}>{source.status}</span></p>
          <p><strong>Description:</strong> {source.description || '-'}</p>
          <p><strong>Last Sync:</strong> {source.last_sync_at ? new Date(source.last_sync_at).toLocaleString() : 'Never'}</p>
          <p><strong>Created:</strong> {new Date(source.created_at).toLocaleString()}</p>
        </div>
        {source.connection_config && (
          <div className="detail-card">
            <h3>Connection Config</h3>
            <pre>{JSON.stringify(source.connection_config, null, 2)}</pre>
          </div>
        )}
      </div>
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>Edit Data Source</h2>
            <div className="form-group">
              <label>Name *</label>
              <input value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Type</label>
              <select value={source.source_type} disabled>
                {DATA_SOURCE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Status</label>
              <select value={source.status} disabled>
                {DATA_SOURCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => setEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
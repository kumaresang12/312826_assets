import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_data_source, update_data_source, test_data_source_connection, sync_data_source } from '../api-client'
import type { DataSourceResponse, DataSourceUpdate } from '../types'
export default function DataSourceDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [source, setSource] = useState<DataSourceResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState<{ name: string; description: string; connection_config: string }>({ name: '', description: '', connection_config: '{}' })
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  useEffect(() => {
    if (!id) return
    setLoading(true)
    get_data_source(id).then(setSource).catch(e => setToast((e as Error).message)).finally(() => setLoading(false))
  }, [id])
  const openEdit = () => { if (source) { setForm({ name: source.name, description: source.description || '', connection_config: JSON.stringify(source.connection_config, null, 2) }); setModalOpen(true) } }
  const handleSave = async () => {
    if (!id) return
    setSaving(true)
    try { await update_data_source(id, { name: form.name, description: form.description, connection_config: JSON.parse(form.connection_config) } as DataSourceUpdate); setToast('Data source updated'); setModalOpen(false); const s = await get_data_source(id); setSource(s) }
    catch (e) { setToast((e as Error).message) }
    finally { setSaving(false) }
  }
  const handleTest = async () => {
    if (!id) return
    setTesting(true); setTestResult(null)
    try { const res = await test_data_source_connection(id); setTestResult({ success: res.success, message: res.message }) }
    catch (e) { setTestResult({ success: false, message: (e as Error).message }) }
    finally { setTesting(false) }
  }
  const handleSync = async () => {
    if (!id) return
    setSyncing(true)
    try { await sync_data_source(id); setToast('Sync started'); const s = await get_data_source(id); setSource(s) }
    catch (e) { setToast((e as Error).message) }
    finally { setSyncing(false) }
  }
  if (loading) return <div className="page-content"><div className="loading-skeleton skeleton-card" /></div>
  if (!source) return <div className="page-content"><p>Data source not found</p></div>
  const statusColors: Record<string, string> = { connected: 'green', disconnected: 'gray', error: 'red', syncing: 'blue' }
  return (
    <>
      <header className="page-header">
        <div className="breadcrumb"><a onClick={() => navigate('/data-sources')}>Data Sources</a><span>/</span><span>{source.name}</span></div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
          <div><h1 className="page-title">{source.name}</h1><p className="page-subtitle">{source.description || 'No description'}</p></div>
          <div className="page-actions">
            <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
            <button className="btn btn-secondary" onClick={handleTest} disabled={testing}>{testing ? 'Testing...' : '🔌 Test Connection'}</button>
            <button className="btn btn-secondary" onClick={handleSync} disabled={syncing}>{syncing ? 'Syncing...' : '🔄 Sync'}</button>
            <button className="btn btn-primary" onClick={openEdit}>Edit</button>
          </div>
        </div>
      </header>
      <div className="page-content">
        {testResult && <div className={`toast ${testResult.success ? 'success' : 'error'}`} style={{ position: 'relative', marginBottom: '20px' }} onClick={() => setTestResult(null)}>{testResult.success ? '✓' : '✗'} {testResult.message}</div>}
        <div className="detail-grid">
          <div className="detail-section">
            <div className="detail-section-header">💾 Data Source Details</div>
            <div className="detail-section-body">
              <div className="detail-row"><span className="detail-label">Type</span><span className="detail-value" style={{ textTransform: 'uppercase' }}>{source.source_type}</span></div>
              <div className="detail-row"><span className="detail-label">Status</span><span className={`pill ${statusColors[source.status]}`}>{source.status}</span></div>
              <div className="detail-row"><span className="detail-label">Last Sync</span><span className="detail-value">{source.last_sync_at ? new Date(source.last_sync_at).toLocaleString() : '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{new Date(source.created_at).toLocaleString()}</span></div>
            </div>
          </div>
          <div className="detail-section">
            <div className="detail-section-header">🔧 Connection Config</div>
            <div className="detail-section-body"><pre className="json-view">{JSON.stringify(source.connection_config, null, 2)}</pre></div>
          </div>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}><div className="modal" onClick={e => e.stopPropagation()}>
          <div className="modal-header"><h2 className="modal-title">Edit Data Source</h2><button className="modal-close" onClick={() => setModalOpen(false)}>✕</button></div>
          <div className="modal-body">
            <div className="form-group"><label className="form-label">Name</label><input className="input form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label">Description</label><textarea className="input form-input" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label">Connection Config (JSON)</label><textarea className="input form-input" style={{ fontFamily: 'monospace' }} value={form.connection_config} onChange={e => setForm(f => ({ ...f, connection_config: e.target.value }))} rows={4} /></div>
          </div>
          <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
        </div></div>
      )}
      {toast && <div className="toast info" onClick={() => setToast(null)}>{toast}</div>}
    </>
  )
}
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { list_data_sources, create_data_source, delete_data_source, test_data_source_connection, sync_data_source } from '../api-client'
import type { DataSourceResponse, DataSourceCreate, DataSourceListParams, DataSourceType, DataSourceStatus } from '../types'
import { DATA_SOURCE_TYPE_OPTIONS, DATA_SOURCE_STATUS_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'
export default function DataSourcesPage() {
  const navigate = useNavigate()
  const [sources, setSources] = useState<DataSourceResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<DataSourceListParams>({})
  const [createModal, setCreateModal] = useState(false)
  const [form, setForm] = useState<DataSourceCreate>({ name: '', source_type: 'api', connection_config: {} })
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState<string | null>(null)
  const [syncing, setSyncing] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const loadData = async (params: DataSourceListParams) => {
    setLoading(true)
    try {
      const res = await list_data_sources(params)
      setSources(res.items)
    } catch (e) { setError((e as Error).message) }
    finally { setLoading(false) }
  }
  useEffect(() => { loadData(filters) }, [filters])
  const handleCreate = async () => {
    if (!form.name) return
    setSaving(true)
    try {
      await create_data_source(form)
      setCreateModal(false)
      setForm({ name: '', source_type: 'api', connection_config: {} })
      loadData(filters)
      setToast('Data source created')
    } catch (e) { setToast((e as Error).message) }
    finally { setSaving(false) }
  }
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this data source?')) return
    try {
      await delete_data_source(id)
      loadData(filters)
      setToast('Data source deleted')
    } catch (e) { setToast((e as Error).message) }
  }
  const handleTest = async (id: string) => {
    setTesting(id)
    try {
      const res = await test_data_source_connection(id)
      setToast(res.success ? 'Connection successful' : `Connection failed: ${res.message || 'Unknown error'}`)
    } catch (e) { setToast((e as Error).message) }
    finally { setTesting(null) }
  }
  const handleSync = async (id: string) => {
    setSyncing(id)
    try {
      const res = await sync_data_source(id)
      setToast(res.success ? 'Sync completed' : `Sync failed: ${res.message || 'Unknown error'}`)
    } catch (e) { setToast((e as Error).message) }
    finally { setSyncing(null) }
  }
  const columns: Column<DataSourceResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'source_type', header: 'Type' },
    { key: 'status', header: 'Status', render: (v) => <span className={`status-badge status-${v}`}>{String(v)}</span> },
    { key: 'last_sync_at', header: 'Last Sync', render: (v) => v ? new Date(String(v)).toLocaleString() : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="action-buttons">
        <button className="btn btn-sm" onClick={() => navigate(`/data-sources/${row.id}`)}>View</button>
        <button className="btn btn-sm" onClick={() => handleTest(row.id)} disabled={testing === row.id}>{testing === row.id ? '...' : 'Test'}</button>
        <button className="btn btn-sm" onClick={() => handleSync(row.id)} disabled={syncing === row.id}>{syncing === row.id ? '...' : 'Sync'}</button>
        <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row.id)}>Delete</button>
      </div>
    )}
  ]
  return (
    <div className="page">
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
      <div className="page-header">
        <h1>Data Sources</h1>
        <button className="btn btn-primary" onClick={() => setCreateModal(true)}>+ New Data Source</button>
      </div>
      <div className="filter-bar">
        <input placeholder="Search..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value })} />
        <select value={filters.source_type || ''} onChange={e => setFilters({ ...filters, source_type: (e.target.value || undefined) as DataSourceType | undefined })}>
          <option value="">All Types</option>
          {DATA_SOURCE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: (e.target.value || undefined) as DataSourceStatus | undefined })}>
          <option value="">All Statuses</option>
          {DATA_SOURCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {loading ? <div className="loading">Loading...</div> : error ? <div className="error-message">{error}</div> : sources.length === 0 ? <div className="empty-state">No data sources found.</div> : <DataTable data={sources} columns={columns} />}
      {createModal && (
        <div className="modal-overlay" onClick={() => setCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>New Data Source</h2>
            <div className="form-group">
              <label>Name *</label>
              <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Type *</label>
              <select value={form.source_type} onChange={e => setForm({ ...form, source_type: e.target.value as DataSourceCreate['source_type'] })}>
                {DATA_SOURCE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => setCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving || !form.name}>{saving ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
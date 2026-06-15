import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { list_data_sources, create_data_source, update_data_source, delete_data_source, sync_data_source } from '../api-client'
import DataTable, { Column } from '../components/DataTable'
import type { DataSourceResponse, DataSourceCreate, DataSourceUpdate, DataSourceListParams, DataSourceType, DataSourceStatus } from '../types'
import { DATA_SOURCE_TYPE_OPTIONS, DATA_SOURCE_STATUS_OPTIONS } from '../types'
const statusColors: Record<DataSourceStatus, string> = { connected: 'green', disconnected: 'gray', error: 'red', syncing: 'blue' }
export default function DataSourcesPage() {
  const navigate = useNavigate()
  const [sources, setSources] = useState<DataSourceResponse[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<DataSourceListParams>({})
  const [modalOpen, setModalOpen] = useState(false)
  const [editItem, setEditItem] = useState<DataSourceResponse | null>(null)
  const [form, setForm] = useState<{ name: string; description: string; source_type: DataSourceType; connection_config: string }>({ name: '', description: '', source_type: 'postgresql', connection_config: '{}' })
  const [saving, setSaving] = useState(false)
  const [syncing, setSyncing] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const loadData = async (p = page) => {
    setLoading(true)
    try { const res = await list_data_sources({ ...filters, page: p, page_size: 20 }); setSources(res.items); setTotal(res.total) }
    catch (e) { setToast((e as Error).message) }
    finally { setLoading(false) }
  }
  useEffect(() => { loadData(1); setPage(1) }, [filters])
  const openCreate = () => { setEditItem(null); setForm({ name: '', description: '', source_type: 'postgresql', connection_config: '{}' }); setModalOpen(true) }
  const openEdit = (item: DataSourceResponse, e: React.MouseEvent) => { e.stopPropagation(); setEditItem(item); setForm({ name: item.name, description: item.description || '', source_type: item.source_type, connection_config: JSON.stringify(item.connection_config, null, 2) }); setModalOpen(true) }
  const handleSubmit = async () => {
    setSaving(true)
    try {
      if (editItem) { await update_data_source(editItem.id, { name: form.name, description: form.description, connection_config: JSON.parse(form.connection_config) } as DataSourceUpdate); setToast('Data source updated') }
      else { await create_data_source({ name: form.name, description: form.description, source_type: form.source_type, connection_config: JSON.parse(form.connection_config) } as DataSourceCreate); setToast('Data source created') }
      setModalOpen(false); loadData()
    } catch (e) { setToast((e as Error).message) }
    finally { setSaving(false) }
  }
  const handleDelete = async (item: DataSourceResponse, e: React.MouseEvent) => {
    e.stopPropagation()
    if (!window.confirm(`Delete data source "${item.name}"?`)) return
    try { await delete_data_source(item.id); setToast('Data source deleted'); loadData() }
    catch (e) { setToast((e as Error).message) }
  }
  const handleSync = async (item: DataSourceResponse, e: React.MouseEvent) => {
    e.stopPropagation()
    setSyncing(item.id)
    try { await sync_data_source(item.id); setToast('Sync started'); loadData() }
    catch (e) { setToast((e as Error).message) }
    finally { setSyncing(null) }
  }
  const columns: Column<DataSourceResponse>[] = [
    { key: 'name', header: 'Name', render: (_, r) => <strong>{r.name}</strong> },
    { key: 'source_type', header: 'Type', render: v => <span style={{ textTransform: 'uppercase' }}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${statusColors[v as DataSourceStatus]}`}>{String(v)}</span> },
    { key: 'last_sync_at', header: 'Last Sync', render: v => v ? new Date(String(v)).toLocaleString() : '-' },
    { key: 'id', header: '', render: (_, r) => <div className="actions-cell"><button className="action-btn" onClick={e => handleSync(r, e)} disabled={syncing === r.id} title="Sync">{syncing === r.id ? '...' : '🔄'}</button><button className="action-btn" onClick={e => openEdit(r, e)}>✏️</button><button className="action-btn danger" onClick={e => handleDelete(r, e)}>🗑️</button></div> }
  ]
  return (
    <>
      <header className="page-header"><h1 className="page-title">Data Sources</h1><p className="page-subtitle">Manage data connections</p><div className="page-actions"><button className="btn btn-primary" onClick={openCreate}>+ Add Data Source</button></div></header>
      <div className="page-content">
        <div className="filters-bar">
          <div className="filter-group"><label className="filter-label">Search</label><input className="input" placeholder="Search..." onChange={e => setFilters(f => ({ ...f, search: e.target.value || undefined }))} /></div>
          <div className="filter-group"><label className="filter-label">Type</label><select className="input" value={filters.source_type || ''} onChange={e => setFilters(f => ({ ...f, source_type: e.target.value as DataSourceType || undefined }))}><option value="">All</option>{DATA_SOURCE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.toUpperCase()}</option>)}</select></div>
          <div className="filter-group"><label className="filter-label">Status</label><select className="input" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as DataSourceStatus || undefined }))}><option value="">All</option>{DATA_SOURCE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
        </div>
        <div className="card"><DataTable data={sources} columns={columns} onRowClick={(r: DataSourceResponse) => navigate(`/data-sources/${r.id}`)} emptyMessage="No data sources found" /></div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}><div className="modal" onClick={e => e.stopPropagation()}>
          <div className="modal-header"><h2 className="modal-title">{editItem ? 'Edit Data Source' : 'Create Data Source'}</h2><button className="modal-close" onClick={() => setModalOpen(false)}>✕</button></div>
          <div className="modal-body">
            <div className="form-group"><label className="form-label">Name <span className="required">*</span></label><input className="input form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label">Description</label><textarea className="input form-input" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label">Type <span className="required">*</span></label><select className="input form-input" value={form.source_type} onChange={e => setForm(f => ({ ...f, source_type: e.target.value as DataSourceType }))} disabled={!!editItem}>{DATA_SOURCE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.toUpperCase()}</option>)}</select></div>
            <div className="form-group"><label className="form-label">Connection Config (JSON) <span className="required">*</span></label><textarea className="input form-input" style={{ fontFamily: 'monospace' }} value={form.connection_config} onChange={e => setForm(f => ({ ...f, connection_config: e.target.value }))} rows={4} /></div>
          </div>
          <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit} disabled={saving || !form.name}>{saving ? 'Saving...' : 'Save'}</button></div>
        </div></div>
      )}
      {toast && <div className="toast info" onClick={() => setToast(null)}>{toast}</div>}
    </>
  )
}
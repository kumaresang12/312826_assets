import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { list_pipelines, create_pipeline, update_pipeline, delete_pipeline, execute_pipeline } from '../api-client'
import DataTable, { Column } from '../components/DataTable'
import type { PipelineResponse, PipelineCreate, PipelineUpdate, PipelineListParams, PipelineStatus } from '../types'
import { PIPELINE_STATUS_OPTIONS } from '../types'
const statusColors: Record<PipelineStatus, string> = { active: 'green', inactive: 'gray', paused: 'yellow', error: 'red' }
export default function PipelinesPage() {
  const navigate = useNavigate()
  const [pipelines, setPipelines] = useState<PipelineResponse[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<PipelineListParams>({})
  const [modalOpen, setModalOpen] = useState(false)
  const [execModal, setExecModal] = useState<PipelineResponse | null>(null)
  const [editItem, setEditItem] = useState<PipelineResponse | null>(null)
  const [form, setForm] = useState<{ name: string; description: string; schedule: string; steps: string }>({ name: '', description: '', schedule: '', steps: '[]' })
  const [execForm, setExecForm] = useState<{ input_parameters: string; priority: string }>({ input_parameters: '{}', priority: 'normal' })
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const loadData = async (p = page) => {
    setLoading(true)
    try { const res = await list_pipelines({ ...filters, page: p, page_size: 20 }); setPipelines(res.items); setTotal(res.total) }
    catch (e) { setToast((e as Error).message) }
    finally { setLoading(false) }
  }
  useEffect(() => { loadData(1); setPage(1) }, [filters])
  const openCreate = () => { setEditItem(null); setForm({ name: '', description: '', schedule: '', steps: '[]' }); setModalOpen(true) }
  const openEdit = (item: PipelineResponse, e: React.MouseEvent) => { e.stopPropagation(); setEditItem(item); setForm({ name: item.name, description: item.description || '', schedule: item.schedule || '', steps: JSON.stringify(item.steps, null, 2) }); setModalOpen(true) }
  const handleSubmit = async () => {
    setSaving(true)
    try {
      const steps = JSON.parse(form.steps)
      if (editItem) { await update_pipeline(editItem.id, { name: form.name, description: form.description, schedule: form.schedule || undefined, steps } as PipelineUpdate); setToast('Pipeline updated') }
      else { await create_pipeline({ name: form.name, description: form.description, schedule: form.schedule || undefined, steps } as PipelineCreate); setToast('Pipeline created') }
      setModalOpen(false); loadData()
    } catch (e) { setToast((e as Error).message) }
    finally { setSaving(false) }
  }
  const handleDelete = async (item: PipelineResponse, e: React.MouseEvent) => {
    e.stopPropagation()
    if (!window.confirm(`Delete pipeline "${item.name}"?`)) return
    try { await delete_pipeline(item.id); setToast('Pipeline deleted'); loadData() }
    catch (e) { setToast((e as Error).message) }
  }
  const openExec = (item: PipelineResponse, e: React.MouseEvent) => { e.stopPropagation(); setExecModal(item); setExecForm({ input_parameters: '{}', priority: 'normal' }) }
  const handleExec = async () => {
    if (!execModal) return
    setSaving(true)
    try {
      const res = await execute_pipeline(execModal.id, { input_parameters: JSON.parse(execForm.input_parameters), priority: execForm.priority })
      setToast('Execution started'); setExecModal(null); navigate(`/executions/${res.id}`)
    } catch (e) { setToast((e as Error).message) }
    finally { setSaving(false) }
  }
  const columns: Column<PipelineResponse>[] = [
    { key: 'name', header: 'Name', render: (_, r) => <strong>{r.name}</strong> },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${statusColors[v as PipelineStatus]}`}>{String(v)}</span> },
    { key: 'schedule', header: 'Schedule', render: v => v ? String(v) : '-' },
    { key: 'created_at', header: 'Created', render: v => v ? new Date(String(v)).toLocaleString() : '-' },
    { key: 'id', header: '', render: (_, r) => <div className="actions-cell"><button className="action-btn" onClick={e => openExec(r, e)} title="Execute">▶️</button><button className="action-btn" onClick={e => openEdit(r, e)}>✏️</button><button className="action-btn danger" onClick={e => handleDelete(r, e)}>🗑️</button></div> }
  ]
  return (
    <>
      <header className="page-header"><h1 className="page-title">Pipelines</h1><p className="page-subtitle">Manage data processing pipelines</p><div className="page-actions"><button className="btn btn-primary" onClick={openCreate}>+ Add Pipeline</button></div></header>
      <div className="page-content">
        <div className="filters-bar">
          <div className="filter-group"><label className="filter-label">Search</label><input className="input" placeholder="Search..." onChange={e => setFilters(f => ({ ...f, search: e.target.value || undefined }))} /></div>
          <div className="filter-group"><label className="filter-label">Status</label><select className="input" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as PipelineStatus || undefined }))}><option value="">All</option>{PIPELINE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
        </div>
        <div className="card"><DataTable data={pipelines} columns={columns} onRowClick={(r: PipelineResponse) => navigate(`/pipelines/${r.id}`)} emptyMessage="No pipelines found" /></div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}><div className="modal" onClick={e => e.stopPropagation()}>
          <div className="modal-header"><h2 className="modal-title">{editItem ? 'Edit Pipeline' : 'Create Pipeline'}</h2><button className="modal-close" onClick={() => setModalOpen(false)}>✕</button></div>
          <div className="modal-body">
            <div className="form-group"><label className="form-label">Name <span className="required">*</span></label><input className="input form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label">Description</label><textarea className="input form-input" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label">Schedule (cron)</label><input className="input form-input" value={form.schedule} onChange={e => setForm(f => ({ ...f, schedule: e.target.value }))} placeholder="0 0 * * *" /></div>
            <div className="form-group"><label className="form-label">Steps (JSON) <span className="required">*</span></label><textarea className="input form-input" style={{ fontFamily: 'monospace' }} value={form.steps} onChange={e => setForm(f => ({ ...f, steps: e.target.value }))} rows={8} /></div>
          </div>
          <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit} disabled={saving || !form.name}>{saving ? 'Saving...' : 'Save'}</button></div>
        </div></div>
      )}
      {execModal && (
        <div className="modal-overlay" onClick={() => setExecModal(null)}><div className="modal" onClick={e => e.stopPropagation()}>
          <div className="modal-header"><h2 className="modal-title">Execute Pipeline</h2><button className="modal-close" onClick={() => setExecModal(null)}>✕</button></div>
          <div className="modal-body">
            <p style={{ marginBottom: '20px', color: 'var(--text-secondary)' }}>Execute "{execModal.name}"</p>
            <div className="form-group"><label className="form-label">Input Parameters (JSON)</label><textarea className="input form-input" style={{ fontFamily: 'monospace' }} value={execForm.input_parameters} onChange={e => setExecForm(f => ({ ...f, input_parameters: e.target.value }))} rows={6} /></div>
            <div className="form-group"><label className="form-label">Priority</label><select className="input form-input" value={execForm.priority} onChange={e => setExecForm(f => ({ ...f, priority: e.target.value }))}><option value="low">low</option><option value="normal">normal</option><option value="high">high</option><option value="critical">critical</option></select></div>
          </div>
          <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setExecModal(null)}>Cancel</button><button className="btn btn-primary" onClick={handleExec} disabled={saving}>{saving ? 'Starting...' : 'Execute'}</button></div>
        </div></div>
      )}
      {toast && <div className="toast info" onClick={() => setToast(null)}>{toast}</div>}
    </>
  )
}
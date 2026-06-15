import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { list_analyses, list_data_sources, create_analysis, delete_analysis, run_analysis } from '../api-client'
import DataTable, { Column } from '../components/DataTable'
import type { AnalysisResponse, AnalysisCreate, AnalysisListParams, AnalysisType, AnalysisStatus, DataSourceResponse } from '../types'
import { ANALYSIS_TYPE_OPTIONS, ANALYSIS_STATUS_OPTIONS } from '../types'
const statusColors: Record<AnalysisStatus, string> = { pending: 'gray', running: 'blue', completed: 'green', failed: 'red' }
export default function AnalysesPage() {
  const navigate = useNavigate()
  const [analyses, setAnalyses] = useState<AnalysisResponse[]>([])
  const [dataSources, setDataSources] = useState<DataSourceResponse[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<AnalysisListParams>({})
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState<{ name: string; description: string; analysis_type: AnalysisType; data_source_id: string; configuration: string; auto_generate_insights: boolean }>({ name: '', description: '', analysis_type: 'trend', data_source_id: '', configuration: '{}', auto_generate_insights: true })
  const [saving, setSaving] = useState(false)
  const [running, setRunning] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const loadData = async (p = page) => {
    setLoading(true)
    try { const [res, dsRes] = await Promise.all([list_analyses({ ...filters, page: p, page_size: 20 }), list_data_sources({ page_size: 100 })]); setAnalyses(res.items); setTotal(res.total); setDataSources(dsRes.items) }
    catch (e) { setToast((e as Error).message) }
    finally { setLoading(false) }
  }
  useEffect(() => { loadData(1); setPage(1) }, [filters])
  const openCreate = () => { setForm({ name: '', description: '', analysis_type: 'trend', data_source_id: dataSources[0]?.id || '', configuration: '{}', auto_generate_insights: true }); setModalOpen(true) }
  const handleSubmit = async () => {
    setSaving(true)
    try { await create_analysis({ name: form.name, description: form.description, analysis_type: form.analysis_type, data_source_id: form.data_source_id, configuration: JSON.parse(form.configuration), auto_generate_insights: form.auto_generate_insights } as AnalysisCreate); setToast('Analysis created'); setModalOpen(false); loadData() }
    catch (e) { setToast((e as Error).message) }
    finally { setSaving(false) }
  }
  const handleDelete = async (item: AnalysisResponse, e: React.MouseEvent) => {
    e.stopPropagation()
    if (!window.confirm(`Delete analysis "${item.name}"?`)) return
    try { await delete_analysis(item.id); setToast('Analysis deleted'); loadData() }
    catch (e) { setToast((e as Error).message) }
  }
  const handleRun = async (item: AnalysisResponse, e: React.MouseEvent) => {
    e.stopPropagation()
    if (item.status !== 'pending') return
    setRunning(item.id)
    try { await run_analysis(item.id); setToast('Analysis started'); loadData() }
    catch (e) { setToast((e as Error).message) }
    finally { setRunning(null) }
  }
  const columns: Column<AnalysisResponse>[] = [
    { key: 'name', header: 'Name', render: (_, r) => <strong>{r.name}</strong> },
    { key: 'analysis_type', header: 'Type', render: v => <span style={{ textTransform: 'capitalize' }}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${statusColors[v as AnalysisStatus]}`}>{String(v)}</span> },
    { key: 'data_source_id', header: 'Data Source', render: v => String(v).slice(0, 8) + '...' },
    { key: 'created_at', header: 'Created', render: v => v ? new Date(String(v)).toLocaleString() : '-' },
    { key: 'id', header: '', render: (_, r) => <div className="actions-cell">{r.status === 'pending' && <button className="action-btn" onClick={e => handleRun(r, e)} disabled={running === r.id} title="Run">{running === r.id ? '...' : '▶️'}</button>}<button className="action-btn danger" onClick={e => handleDelete(r, e)}>🗑️</button></div> }
  ]
  const totalPages = Math.ceil(total / 20)
  return (
    <>
      <header className="page-header"><h1 className="page-title">Analyses</h1><p className="page-subtitle">Manage data analyses</p><div className="page-actions"><button className="btn btn-primary" onClick={openCreate}>+ Add Analysis</button></div></header>
      <div className="page-content">
        <div className="filters-bar">
          <div className="filter-group"><label className="filter-label">Search</label><input className="input" placeholder="Search..." onChange={e => setFilters(f => ({ ...f, search: e.target.value || undefined }))} /></div>
          <div className="filter-group"><label className="filter-label">Type</label><select className="input" value={filters.analysis_type || ''} onChange={e => setFilters(f => ({ ...f, analysis_type: e.target.value as AnalysisType || undefined }))}><option value="">All</option>{ANALYSIS_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
          <div className="filter-group"><label className="filter-label">Status</label><select className="input" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as AnalysisStatus || undefined }))}><option value="">All</option>{ANALYSIS_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
        </div>
        <div className="card"><DataTable data={analyses} columns={columns} onRowClick={(r: AnalysisResponse) => navigate(`/analyses/${r.id}`)} emptyMessage="No analyses found" /></div>
        {totalPages > 1 && <div className="pagination"><button className="btn" disabled={page === 1} onClick={() => { setPage(p => p - 1); loadData(page - 1) }}>Previous</button><span>Page {page} of {totalPages}</span><button className="btn" disabled={page === totalPages} onClick={() => { setPage(p => p + 1); loadData(page + 1) }}>Next</button></div>}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Create Analysis</h2><button className="modal-close" onClick={() => setModalOpen(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name <span className="required">*</span></label><input className="input form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="input form-input" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Type <span className="required">*</span></label><select className="input form-input" value={form.analysis_type} onChange={e => setForm(f => ({ ...f, analysis_type: e.target.value as AnalysisType }))}>{ANALYSIS_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Data Source <span className="required">*</span></label><select className="input form-input" value={form.data_source_id} onChange={e => setForm(f => ({ ...f, data_source_id: e.target.value }))}>{dataSources.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Configuration (JSON)</label><textarea className="input form-input" value={form.configuration} onChange={e => setForm(f => ({ ...f, configuration: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label"><input type="checkbox" checked={form.auto_generate_insights} onChange={e => setForm(f => ({ ...f, auto_generate_insights: e.target.checked }))} /> Auto-generate insights</label></div>
            </div>
            <div className="modal-footer"><button className="btn" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit} disabled={saving || !form.name || !form.data_source_id}>{saving ? 'Creating...' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </>
  )
}
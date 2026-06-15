import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { list_agents, create_agent, update_agent, delete_agent } from '../api-client'
import DataTable, { Column } from '../components/DataTable'
import type { AgentResponse, AgentCreate, AgentUpdate, AgentListParams, AgentType, AgentStatus } from '../types'
import { AGENT_TYPE_OPTIONS, AGENT_STATUS_OPTIONS } from '../types'
const statusColors: Record<AgentStatus, string> = { active: 'green', inactive: 'gray', error: 'red', maintenance: 'yellow' }
export default function AgentsPage() {
  const navigate = useNavigate()
  const [agents, setAgents] = useState<AgentResponse[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<AgentListParams>({})
  const [modalOpen, setModalOpen] = useState(false)
  const [editItem, setEditItem] = useState<AgentResponse | null>(null)
  const [form, setForm] = useState<AgentCreate>({ name: '', agent_type: 'data_processor' })
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null)
  const loadData = async (p = page) => {
    setLoading(true)
    try {
      const res = await list_agents({ ...filters, page: p, page_size: 20 })
      setAgents(res.items)
      setTotal(res.total)
    } catch (e) { setToast((e as Error).message) }
    finally { setLoading(false) }
  }
  useEffect(() => { loadData(1); setPage(1) }, [filters])
  const handleSearch = (v: string) => {
    if (searchDebounce) clearTimeout(searchDebounce)
    setSearchDebounce(setTimeout(() => setFilters(f => ({ ...f, search: v || undefined })), 300))
  }
  const openCreate = () => { setEditItem(null); setForm({ name: '', agent_type: 'data_processor' }); setModalOpen(true) }
  const openEdit = (item: AgentResponse, e: React.MouseEvent) => { e.stopPropagation(); setEditItem(item); setForm({ name: item.name, description: item.description ?? undefined, agent_type: item.agent_type }); setModalOpen(true) }
  const handleSubmit = async () => {
    setSaving(true)
    try {
      if (editItem) { await update_agent(editItem.id, form as AgentUpdate); setToast('Agent updated') }
      else { await create_agent(form); setToast('Agent created') }
      setModalOpen(false); loadData()
    } catch (e) { setToast((e as Error).message) }
    finally { setSaving(false) }
  }
  const handleDelete = async (item: AgentResponse, e: React.MouseEvent) => {
    e.stopPropagation()
    if (!window.confirm(`Delete agent "${item.name}"?`)) return
    try { await delete_agent(item.id); setToast('Agent deleted'); loadData() }
    catch (e) { setToast((e as Error).message) }
  }
  const handleStatusChange = async (item: AgentResponse, status: AgentStatus) => {
    try { await update_agent(item.id, { status }); loadData() }
    catch (e) { setToast((e as Error).message) }
  }
  const columns: Column<AgentResponse>[] = [
    { key: 'name', header: 'Name', render: (_, r) => <strong>{r.name}</strong> },
    { key: 'agent_type', header: 'Type', render: v => <span style={{ textTransform: 'capitalize' }}>{String(v).replace(/_/g, ' ')}</span> },
    { key: 'status', header: 'Status', render: (v, r) => <select className="inline-select" value={String(v)} onClick={e => e.stopPropagation()} onChange={e => handleStatusChange(r, e.target.value as AgentStatus)}>{AGENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select> },
    { key: 'created_at', header: 'Created', render: v => v ? new Date(String(v)).toLocaleString() : '-' },
    { key: 'id', header: '', render: (_, r) => <div className="actions-cell"><button className="action-btn" onClick={e => openEdit(r, e)}>✏️</button><button className="action-btn danger" onClick={e => handleDelete(r, e)}>🗑️</button></div> }
  ]
  return (
    <>
      <header className="page-header">
        <h1 className="page-title">Agents</h1>
        <p className="page-subtitle">Manage your AI agents</p>
        <div className="page-actions"><button className="btn btn-primary" onClick={openCreate}>+ Add Agent</button></div>
      </header>
      <div className="page-content">
        <div className="filters-bar">
          <div className="filter-group"><label className="filter-label">Search</label><input className="input" placeholder="Search agents..." onChange={e => handleSearch(e.target.value)} /></div>
          <div className="filter-group"><label className="filter-label">Type</label><select className="input" value={filters.agent_type || ''} onChange={e => setFilters(f => ({ ...f, agent_type: e.target.value as AgentType || undefined }))}><option value="">All Types</option>{AGENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}</select></div>
          <div className="filter-group"><label className="filter-label">Status</label><select className="input" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as AgentStatus || undefined }))}><option value="">All Status</option>{AGENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
        </div>
        <div className="card">
          <DataTable data={agents} columns={columns} onRowClick={(r: AgentResponse) => navigate(`/agents/${r.id}`)} emptyMessage="No agents found" />
          {total > 20 && <div className="pagination"><span className="pagination-info">Showing {agents.length} of {total}</span><div className="pagination-controls"><button className="page-btn" disabled={page === 1} onClick={() => { setPage(p => p - 1); loadData(page - 1) }}>←</button><button className="page-btn active">{page}</button><button className="page-btn" disabled={page * 20 >= total} onClick={() => { setPage(p => p + 1); loadData(page + 1) }}>→</button></div></div>}
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">{editItem ? 'Edit Agent' : 'Create Agent'}</h2><button className="modal-close" onClick={() => setModalOpen(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name <span className="required">*</span></label><input className="input form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="input form-input" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Type <span className="required">*</span></label><select className="input form-input" value={form.agent_type} onChange={e => setForm(f => ({ ...f, agent_type: e.target.value as AgentType }))} disabled={!!editItem}>{AGENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}</select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit} disabled={saving || !form.name}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast info" onClick={() => setToast(null)}>{toast}</div>}
    </>
  )
}
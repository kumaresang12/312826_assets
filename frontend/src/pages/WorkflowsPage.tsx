import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { list_workflows, create_workflow, delete_workflow, execute_workflow } from '../api-client'
import type { WorkflowResponse, WorkflowCreate, WorkflowListParams, WorkflowStatus } from '../types'
import { WORKFLOW_STATUS_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'
export default function WorkflowsPage() {
  const navigate = useNavigate()
  const [workflows, setWorkflows] = useState<WorkflowResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<WorkflowListParams>({})
  const [createModal, setCreateModal] = useState(false)
  const [form, setForm] = useState<WorkflowCreate>({ name: '' })
  const [saving, setSaving] = useState(false)
  const [executing, setExecuting] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const loadData = async (params: WorkflowListParams) => {
    setLoading(true)
    try {
      const res = await list_workflows(params)
      setWorkflows(res.items)
    } catch (e) { setError((e as Error).message) }
    finally { setLoading(false) }
  }
  useEffect(() => { loadData(filters) }, [filters])
  const handleCreate = async () => {
    if (!form.name) return
    setSaving(true)
    try {
      await create_workflow(form)
      setCreateModal(false)
      setForm({ name: '' })
      loadData(filters)
      setToast('Workflow created')
    } catch (e) { setToast((e as Error).message) }
    finally { setSaving(false) }
  }
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this workflow?')) return
    try {
      await delete_workflow(id)
      loadData(filters)
      setToast('Workflow deleted')
    } catch (e) { setToast((e as Error).message) }
  }
  const handleExecute = async (id: string) => {
    setExecuting(id)
    try {
      const res = await execute_workflow(id)
      setToast(`Execution started: ${res.id}`)
    } catch (e) { setToast((e as Error).message) }
    finally { setExecuting(null) }
  }
  const columns: Column<WorkflowResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: (v) => <span className={`status-badge status-${v}`}>{String(v)}</span> },
    { key: 'version', header: 'Version' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="action-buttons">
        <button className="btn btn-sm" onClick={() => navigate(`/workflows/${row.id}`)}>View</button>
        <button className="btn btn-sm btn-success" onClick={() => handleExecute(row.id)} disabled={executing === row.id}>{executing === row.id ? '...' : 'Execute'}</button>
        <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row.id)}>Delete</button>
      </div>
    )}
  ]
  return (
    <div className="page">
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
      <div className="page-header">
        <h1>Workflows</h1>
        <button className="btn btn-primary" onClick={() => setCreateModal(true)}>+ New Workflow</button>
      </div>
      <div className="filter-bar">
        <input placeholder="Search..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value })} />
        <select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: (e.target.value || undefined) as WorkflowStatus | undefined })}>
          <option value="">All Statuses</option>
          {WORKFLOW_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {loading ? <div className="loading">Loading...</div> : error ? <div className="error-message">{error}</div> : workflows.length === 0 ? <div className="empty-state">No workflows found.</div> : <DataTable data={workflows} columns={columns} />}
      {createModal && (
        <div className="modal-overlay" onClick={() => setCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>New Workflow</h2>
            <div className="form-group">
              <label>Name *</label>
              <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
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
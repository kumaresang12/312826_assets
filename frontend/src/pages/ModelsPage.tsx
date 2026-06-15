import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { list_models, create_model, delete_model, deploy_model } from '../api-client'
import type { ModelResponse, ModelCreate, ModelListParams, ModelType, ModelStatus } from '../types'
import { MODEL_TYPE_OPTIONS, MODEL_STATUS_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'
export default function ModelsPage() {
  const navigate = useNavigate()
  const [models, setModels] = useState<ModelResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<ModelListParams>({})
  const [createModal, setCreateModal] = useState(false)
  const [form, setForm] = useState<ModelCreate>({ name: '', model_type: 'classification' })
  const [saving, setSaving] = useState(false)
  const [deploying, setDeploying] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const loadData = async (params: ModelListParams) => {
    setLoading(true)
    try {
      const res = await list_models(params)
      setModels(res.items)
    } catch (e) { setError((e as Error).message) }
    finally { setLoading(false) }
  }
  useEffect(() => { loadData(filters) }, [filters])
  const handleCreate = async () => {
    if (!form.name) return
    setSaving(true)
    try {
      await create_model(form)
      setCreateModal(false)
      setForm({ name: '', model_type: 'classification' })
      loadData(filters)
      setToast('Model created')
    } catch (e) { setToast((e as Error).message) }
    finally { setSaving(false) }
  }
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this model?')) return
    try {
      await delete_model(id)
      loadData(filters)
      setToast('Model deleted')
    } catch (e) { setToast((e as Error).message) }
  }
  const handleDeploy = async (id: string) => {
    setDeploying(id)
    try {
      await deploy_model(id)
      loadData(filters)
      setToast('Model deployed')
    } catch (e) { setToast((e as Error).message) }
    finally { setDeploying(null) }
  }
  const columns: Column<ModelResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'model_type', header: 'Type' },
    { key: 'status', header: 'Status', render: (v) => <span className={`status-badge status-${v}`}>{String(v)}</span> },
    { key: 'version', header: 'Version' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="action-buttons">
        <button className="btn btn-sm" onClick={() => navigate(`/models/${row.id}`)}>View</button>
        <button className="btn btn-sm btn-success" onClick={() => handleDeploy(row.id)} disabled={deploying === row.id || row.status === 'deployed'}>{deploying === row.id ? '...' : 'Deploy'}</button>
        <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row.id)}>Delete</button>
      </div>
    )}
  ]
  return (
    <div className="page">
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
      <div className="page-header">
        <h1>Models</h1>
        <button className="btn btn-primary" onClick={() => setCreateModal(true)}>+ New Model</button>
      </div>
      <div className="filter-bar">
        <input placeholder="Search..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value })} />
        <select value={filters.model_type || ''} onChange={e => setFilters({ ...filters, model_type: (e.target.value || undefined) as ModelType | undefined })}>
          <option value="">All Types</option>
          {MODEL_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: (e.target.value || undefined) as ModelStatus | undefined })}>
          <option value="">All Statuses</option>
          {MODEL_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {loading ? <div className="loading">Loading...</div> : error ? <div className="error-message">{error}</div> : models.length === 0 ? <div className="empty-state">No models found.</div> : <DataTable data={models} columns={columns} />}
      {createModal && (
        <div className="modal-overlay" onClick={() => setCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>New Model</h2>
            <div className="form-group">
              <label>Name *</label>
              <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Type *</label>
              <select value={form.model_type} onChange={e => setForm({ ...form, model_type: e.target.value as ModelCreate['model_type'] })}>
                {MODEL_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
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
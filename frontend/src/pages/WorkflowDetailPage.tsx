import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_workflow, update_workflow, delete_workflow, execute_workflow } from '../api-client'
import type { WorkflowDetailResponse, WorkflowUpdate } from '../types'
import { WORKFLOW_STATUS_OPTIONS } from '../types'
export default function WorkflowDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [workflow, setWorkflow] = useState<WorkflowDetailResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editModal, setEditModal] = useState(false)
  const [form, setForm] = useState<WorkflowUpdate>({})
  const [saving, setSaving] = useState(false)
  const [executing, setExecuting] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  useEffect(() => {
    if (!id) return
    const load = async () => {
      setLoading(true)
      try {
        const data = await get_workflow(id)
        setWorkflow(data)
        setForm({ name: data.name, description: data.description ?? undefined, status: data.status })
      } catch (e) { setError((e as Error).message) }
      finally { setLoading(false) }
    }
    load()
  }, [id])
  const handleSave = async () => {
    if (!id) return
    setSaving(true)
    try {
      const updated = await update_workflow(id, form)
      setWorkflow(prev => prev ? { ...prev, ...updated } : null)
      setEditModal(false)
      setToast('Workflow updated')
    } catch (e) { setToast((e as Error).message) }
    finally { setSaving(false) }
  }
  const handleDelete = async () => {
    if (!id || !window.confirm('Delete this workflow?')) return
    try {
      await delete_workflow(id)
      navigate('/workflows')
    } catch (e) { setError((e as Error).message) }
  }
  const handleExecute = async () => {
    if (!id) return
    setExecuting(true)
    try {
      const res = await execute_workflow(id)
      setToast(`Execution started: ${res.id}`)
    } catch (e) { setToast((e as Error).message) }
    finally { setExecuting(false) }
  }
  if (loading) return <div className="loading">Loading...</div>
  if (error) return <div className="error-message">{error}</div>
  if (!workflow) return <div className="empty-state">Workflow not found</div>
  return (
    <div className="page">
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
      <div className="page-header">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
        <h1>{workflow.name}</h1>
        <div className="actions">
          <button className="btn btn-success" onClick={handleExecute} disabled={executing}>{executing ? 'Executing...' : 'Execute'}</button>
          <button className="btn btn-primary" onClick={() => setEditModal(true)}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-card">
          <h3>Details</h3>
          <p><strong>ID:</strong> {workflow.id}</p>
          <p><strong>Status:</strong> <span className={`status-badge status-${workflow.status}`}>{workflow.status}</span></p>
          <p><strong>Version:</strong> {workflow.version}</p>
          <p><strong>Description:</strong> {workflow.description || '-'}</p>
          <p><strong>Created:</strong> {new Date(workflow.created_at).toLocaleString()}</p>
        </div>
        {workflow.definition && (
          <div className="detail-card">
            <h3>Definition</h3>
            <pre>{JSON.stringify(workflow.definition, null, 2)}</pre>
          </div>
        )}
      </div>
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>Edit Workflow</h2>
            <div className="form-group">
              <label>Name *</label>
              <input value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Status</label>
              <select value={form.status || ''} onChange={e => setForm({ ...form, status: e.target.value as WorkflowUpdate['status'] })}>
                {WORKFLOW_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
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
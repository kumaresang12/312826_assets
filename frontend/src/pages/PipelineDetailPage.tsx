import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_pipeline, update_pipeline, delete_pipeline, execute_pipeline } from '../api-client'
import type { PipelineResponse, PipelineUpdate, ExecutionResponse } from '../types'
import { PIPELINE_STATUS_OPTIONS } from '../types'
export default function PipelineDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [pipeline, setPipeline] = useState<PipelineResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editModal, setEditModal] = useState(false)
  const [form, setForm] = useState<PipelineUpdate>({})
  const [saving, setSaving] = useState(false)
  const [executing, setExecuting] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  useEffect(() => {
    if (!id) return
    const load = async () => {
      setLoading(true)
      try {
        const data = await get_pipeline(id)
        setPipeline(data)
        setForm({ name: data.name, description: data.description ?? undefined, status: data.status, steps: data.steps ?? undefined, schedule: data.schedule ?? undefined })
      } catch (e) { setError((e as Error).message) }
      finally { setLoading(false) }
    }
    load()
  }, [id])
  const handleSave = async () => {
    if (!id) return
    setSaving(true)
    try {
      const updated = await update_pipeline(id, form)
      setPipeline(updated)
      setEditModal(false)
      setToast('Pipeline updated')
    } catch (e) { setToast((e as Error).message) }
    finally { setSaving(false) }
  }
  const handleDelete = async () => {
    if (!id || !window.confirm('Delete this pipeline?')) return
    try {
      await delete_pipeline(id)
      navigate('/pipelines')
    } catch (e) { setError((e as Error).message) }
  }
  const handleExecute = async () => {
    if (!id) return
    setExecuting(true)
    try {
      const exec: ExecutionResponse = await execute_pipeline(id)
      setToast(`Execution started: ${exec.id}`)
    } catch (e) { setToast((e as Error).message) }
    finally { setExecuting(false) }
  }
  if (loading) return <div className="loading">Loading...</div>
  if (error) return <div className="error-message">{error}</div>
  if (!pipeline) return <div className="empty-state">Pipeline not found</div>
  return (
    <div className="page">
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
      <div className="page-header">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
        <h1>{pipeline.name}</h1>
        <div className="actions">
          <button className="btn btn-success" onClick={handleExecute} disabled={executing}>{executing ? 'Executing...' : 'Execute'}</button>
          <button className="btn btn-primary" onClick={() => setEditModal(true)}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-card">
          <h3>Details</h3>
          <p><strong>ID:</strong> {pipeline.id}</p>
          <p><strong>Status:</strong> <span className={`status-badge status-${pipeline.status}`}>{pipeline.status}</span></p>
          <p><strong>Description:</strong> {pipeline.description || '-'}</p>
          <p><strong>Schedule:</strong> {pipeline.schedule || '-'}</p>
          <p><strong>Created:</strong> {new Date(pipeline.created_at).toLocaleString()}</p>
          <p><strong>Updated:</strong> {new Date(pipeline.updated_at).toLocaleString()}</p>
        </div>
        <div className="detail-card">
          <h3>Steps ({pipeline.steps?.length || 0})</h3>
          {pipeline.steps && pipeline.steps.length > 0 ? (
            <table className="data-table">
              <thead><tr><th>Order</th><th>Agent</th><th>Config</th></tr></thead>
              <tbody>
                {pipeline.steps.map((s, i) => (
                  <tr key={i}><td>{s.order}</td><td>{s.agent_id}</td><td><code>{JSON.stringify(s.config || {})}</code></td></tr>
                ))}
              </tbody>
            </table>
          ) : <p>No steps defined</p>}
        </div>
      </div>
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>Edit Pipeline</h2>
            <div className="form-group">
              <label>Name *</label>
              <input value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Status</label>
              <select value={form.status || ''} onChange={e => setForm({ ...form, status: e.target.value as PipelineUpdate['status'] })}>
                {PIPELINE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Schedule (cron)</label>
              <input value={form.schedule || ''} onChange={e => setForm({ ...form, schedule: e.target.value })} />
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
import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_model, update_model, delete_model, train_model, deploy_model } from '../api-client'
import type { ModelDetailResponse, ModelUpdate, TrainModelRequest } from '../types'
import { MODEL_TYPE_OPTIONS, MODEL_STATUS_OPTIONS } from '../types'
export default function ModelDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [model, setModel] = useState<ModelDetailResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editModal, setEditModal] = useState(false)
  const [trainModal, setTrainModal] = useState(false)
  const [form, setForm] = useState<ModelUpdate>({})
  const [trainForm, setTrainForm] = useState<TrainModelRequest>({ data_source_id: '' })
  const [saving, setSaving] = useState(false)
  const [training, setTraining] = useState(false)
  const [deploying, setDeploying] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  useEffect(() => {
    if (!id) return
    const load = async () => {
      setLoading(true)
      try {
        const data = await get_model(id)
        setModel(data)
        setForm({ name: data.name, description: data.description ?? undefined })
      } catch (e) { setError((e as Error).message) }
      finally { setLoading(false) }
    }
    load()
  }, [id])
  const handleSave = async () => {
    if (!id) return
    setSaving(true)
    try {
      const updated = await update_model(id, form)
      setModel(prev => prev ? { ...prev, ...updated } : null)
      setEditModal(false)
      setToast('Model updated')
    } catch (e) { setToast((e as Error).message) }
    finally { setSaving(false) }
  }
  const handleDelete = async () => {
    if (!id || !window.confirm('Delete this model?')) return
    try {
      await delete_model(id)
      navigate('/models')
    } catch (e) { setError((e as Error).message) }
  }
  const handleTrain = async () => {
    if (!id || !trainForm.data_source_id) return
    setTraining(true)
    try {
      const updated = await train_model(id, trainForm)
      setModel(prev => prev ? { ...prev, ...updated } : null)
      setTrainModal(false)
      setToast('Training started')
    } catch (e) { setToast((e as Error).message) }
    finally { setTraining(false) }
  }
  const handleDeploy = async () => {
    if (!id) return
    setDeploying(true)
    try {
      const updated = await deploy_model(id)
      setModel(prev => prev ? { ...prev, ...updated } : null)
      setToast('Model deployed')
    } catch (e) { setToast((e as Error).message) }
    finally { setDeploying(false) }
  }
  if (loading) return <div className="loading">Loading...</div>
  if (error) return <div className="error-message">{error}</div>
  if (!model) return <div className="empty-state">Model not found</div>
  return (
    <div className="page">
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
      <div className="page-header">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
        <h1>{model.name}</h1>
        <div className="actions">
          <button className="btn" onClick={() => setTrainModal(true)}>Train</button>
          <button className="btn btn-success" onClick={handleDeploy} disabled={deploying || model.status === 'deployed'}>{deploying ? 'Deploying...' : 'Deploy'}</button>
          <button className="btn btn-primary" onClick={() => setEditModal(true)}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-card">
          <h3>Details</h3>
          <p><strong>ID:</strong> {model.id}</p>
          <p><strong>Type:</strong> {model.model_type}</p>
          <p><strong>Status:</strong> <span className={`status-badge status-${model.status}`}>{model.status}</span></p>
          <p><strong>Version:</strong> {model.version}</p>
          <p><strong>Description:</strong> {model.description || '-'}</p>
          <p><strong>Created:</strong> {new Date(model.created_at).toLocaleString()}</p>
        </div>
        {model.metrics && (
          <div className="detail-card">
            <h3>Metrics</h3>
            <pre>{JSON.stringify(model.metrics, null, 2)}</pre>
          </div>
        )}
        {model.training_history && model.training_history.length > 0 && (
          <div className="detail-card">
            <h3>Training History</h3>
            <table className="data-table">
              <thead><tr><th>Version</th><th>Trained At</th><th>Accuracy</th><th>Data Source</th></tr></thead>
              <tbody>
                {model.training_history.map((th, i) => (
                  <tr key={i}>
                    <td>{th.version}</td>
                    <td>{new Date(th.trained_at).toLocaleString()}</td>
                    <td>{(th.accuracy * 100).toFixed(1)}%</td>
                    <td>{th.data_source_id}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>Edit Model</h2>
            <div className="form-group">
              <label>Name *</label>
              <input value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Type</label>
              <select value={model.model_type} disabled>
                {MODEL_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Status</label>
              <select value={model.status} disabled>
                {MODEL_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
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
      {trainModal && (
        <div className="modal-overlay" onClick={() => setTrainModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>Train Model</h2>
            <div className="form-group">
              <label>Data Source ID *</label>
              <input value={trainForm.data_source_id} onChange={e => setTrainForm({ ...trainForm, data_source_id: e.target.value })} />
            </div>
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => setTrainModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleTrain} disabled={training || !trainForm.data_source_id}>{training ? 'Training...' : 'Train'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_analysis, update_analysis, delete_analysis, run_analysis } from '../api-client'
import type { AnalysisDetailResponse, AnalysisUpdate } from '../types'
import { ANALYSIS_TYPE_OPTIONS, ANALYSIS_STATUS_OPTIONS } from '../types'
export default function AnalysisDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [analysis, setAnalysis] = useState<AnalysisDetailResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editModal, setEditModal] = useState(false)
  const [form, setForm] = useState<AnalysisUpdate>({})
  const [saving, setSaving] = useState(false)
  const [running, setRunning] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  useEffect(() => {
    if (!id) return
    const load = async () => {
      setLoading(true)
      try {
        const data = await get_analysis(id)
        setAnalysis(data)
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
      const updated = await update_analysis(id, form)
      setAnalysis(prev => prev ? { ...prev, ...updated } : null)
      setEditModal(false)
      setToast('Analysis updated')
    } catch (e) { setToast((e as Error).message) }
    finally { setSaving(false) }
  }
  const handleDelete = async () => {
    if (!id || !window.confirm('Delete this analysis?')) return
    try {
      await delete_analysis(id)
      navigate('/analyses')
    } catch (e) { setError((e as Error).message) }
  }
  const handleRun = async () => {
    if (!id) return
    setRunning(true)
    try {
      const updated = await run_analysis(id)
      setAnalysis(prev => prev ? { ...prev, ...updated } : null)
      setToast('Analysis started')
    } catch (e) { setToast((e as Error).message) }
    finally { setRunning(false) }
  }
  if (loading) return <div className="loading">Loading...</div>
  if (error) return <div className="error-message">{error}</div>
  if (!analysis) return <div className="empty-state">Analysis not found</div>
  return (
    <div className="page">
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
      <div className="page-header">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
        <h1>{analysis.name}</h1>
        <div className="actions">
          <button className="btn btn-success" onClick={handleRun} disabled={running}>{running ? 'Running...' : 'Run'}</button>
          <button className="btn btn-primary" onClick={() => setEditModal(true)}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-card">
          <h3>Details</h3>
          <p><strong>ID:</strong> {analysis.id}</p>
          <p><strong>Type:</strong> {analysis.analysis_type}</p>
          <p><strong>Status:</strong> <span className={`status-badge status-${analysis.status}`}>{analysis.status}</span></p>
          <p><strong>Description:</strong> {analysis.description || '-'}</p>
          <p><strong>Created:</strong> {new Date(analysis.created_at).toLocaleString()}</p>
        </div>
        {analysis.results && (
          <div className="detail-card">
            <h3>Results</h3>
            <pre>{JSON.stringify(analysis.results, null, 2)}</pre>
          </div>
        )}
        {analysis.insights && analysis.insights.length > 0 && (
          <div className="detail-card">
            <h3>Insights ({analysis.insights.length})</h3>
            <ul>
              {analysis.insights.map(ins => (
                <li key={ins.id}><strong>{ins.title}</strong> - {ins.insight_type} ({ins.severity})</li>
              ))}
            </ul>
          </div>
        )}
      </div>
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>Edit Analysis</h2>
            <div className="form-group">
              <label>Name *</label>
              <input value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Type</label>
              <select value={analysis.analysis_type} disabled>
                {ANALYSIS_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Status</label>
              <select value={analysis.status} disabled>
                {ANALYSIS_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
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
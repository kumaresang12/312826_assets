import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_agent, get_agent_metrics, update_agent, delete_agent } from '../api-client'
import type { AgentResponse, AgentUpdate, AgentMetricsResponse, TimeRange } from '../types'
import { AGENT_TYPE_OPTIONS, AGENT_STATUS_OPTIONS } from '../types'
export default function AgentDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [agent, setAgent] = useState<AgentResponse | null>(null)
  const [metrics, setMetrics] = useState<AgentMetricsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editModal, setEditModal] = useState(false)
  const [form, setForm] = useState<AgentUpdate>({})
  const [saving, setSaving] = useState(false)
  const [timeRange, setTimeRange] = useState<TimeRange>('24h')
  useEffect(() => {
    if (!id) return
    const load = async () => {
      setLoading(true)
      try {
        const data = await get_agent(id)
        setAgent(data)
        setForm({ name: data.name, description: data.description ?? undefined, configuration: data.configuration ?? undefined })
        const m = await get_agent_metrics(id, timeRange)
        setMetrics(m)
      } catch (e) { setError((e as Error).message) }
      finally { setLoading(false) }
    }
    load()
  }, [id, timeRange])
  const handleSave = async () => {
    if (!id) return
    setSaving(true)
    try {
      const updated = await update_agent(id, form)
      setAgent(updated)
      setEditModal(false)
    } catch (e) { setError((e as Error).message) }
    finally { setSaving(false) }
  }
  const handleDelete = async () => {
    if (!id || !window.confirm('Delete this agent?')) return
    try {
      await delete_agent(id)
      navigate('/agents')
    } catch (e) { setError((e as Error).message) }
  }
  if (loading) return <div className="loading">Loading...</div>
  if (error) return <div className="error-message">{error}</div>
  if (!agent) return <div className="empty-state">Agent not found</div>
  return (
    <div className="page">
      <div className="page-header">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
        <h1>{agent.name}</h1>
        <div className="actions">
          <button className="btn btn-primary" onClick={() => setEditModal(true)}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-card">
          <h3>Details</h3>
          <p><strong>ID:</strong> {agent.id}</p>
          <p><strong>Type:</strong> {agent.agent_type}</p>
          <p><strong>Status:</strong> <span className={`status-badge status-${agent.status}`}>{agent.status}</span></p>
          <p><strong>Description:</strong> {agent.description || '-'}</p>
          <p><strong>Created:</strong> {new Date(agent.created_at).toLocaleString()}</p>
          <p><strong>Updated:</strong> {new Date(agent.updated_at).toLocaleString()}</p>
        </div>
        <div className="detail-card">
          <h3>Metrics</h3>
          <div className="filter-row">
            <select value={timeRange} onChange={e => setTimeRange(e.target.value as TimeRange)}>
              <option value="1h">1 Hour</option>
              <option value="24h">24 Hours</option>
              <option value="7d">7 Days</option>
              <option value="30d">30 Days</option>
            </select>
          </div>
          {metrics && (
            <div className="stats-grid">
              <div className="stat-card"><span className="stat-value">{metrics.execution_count}</span><span className="stat-label">Total Executions</span></div>
              <div className="stat-card"><span className="stat-value">{metrics.success_count}</span><span className="stat-label">Successful</span></div>
              <div className="stat-card"><span className="stat-value">{metrics.failure_count}</span><span className="stat-label">Failed</span></div>
              <div className="stat-card"><span className="stat-value">{metrics.avg_duration_ms?.toFixed(0) || 0}ms</span><span className="stat-label">Avg Time</span></div>
              <div className="stat-card"><span className="stat-value">{(metrics.success_rate_percent || 0).toFixed(1)}%</span><span className="stat-label">Success Rate</span></div>
            </div>
          )}
        </div>
        {agent.configuration && (
          <div className="detail-card">
            <h3>Configuration</h3>
            <pre>{JSON.stringify(agent.configuration, null, 2)}</pre>
          </div>
        )}
      </div>
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>Edit Agent</h2>
            <div className="form-group">
              <label>Name *</label>
              <input value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Type</label>
              <select value={agent.agent_type} disabled>
                {AGENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Status</label>
              <select value={agent.status} disabled>
                {AGENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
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
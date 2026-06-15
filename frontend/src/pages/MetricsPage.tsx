import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_agent, get_agent_metrics, update_agent } from '../api-client'
import type { AgentResponse, AgentMetricsResponse, AgentUpdate, TimeRange } from '../types'
import { AGENT_STATUS_OPTIONS } from '../types'
const TIME_RANGE_OPTIONS: TimeRange[] = ['1h', '24h', '7d', '30d']
export default function AgentDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [agent, setAgent] = useState<AgentResponse | null>(null)
  const [metrics, setMetrics] = useState<AgentMetricsResponse | null>(null)
  const [timeRange, setTimeRange] = useState<TimeRange>('24h')
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState<AgentUpdate>({})
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const loadData = async () => {
    if (!id) return
    setLoading(true)
    try {
      const [a, m] = await Promise.all([get_agent(id), get_agent_metrics(id, timeRange)])
      setAgent(a); setMetrics(m)
    } catch (e) { setToast((e as Error).message) }
    finally { setLoading(false) }
  }
  useEffect(() => { loadData() }, [id, timeRange])
  const openEdit = () => { if (agent) { setForm({ name: agent.name, description: agent.description ?? undefined }); setModalOpen(true) } }
  const handleSave = async () => {
    if (!id) return
    setSaving(true)
    try { await update_agent(id, form); setToast('Agent updated'); setModalOpen(false); loadData() }
    catch (e) { setToast((e as Error).message) }
    finally { setSaving(false) }
  }
  if (loading && !agent) return <div className="page-content"><div className="loading-skeleton skeleton-card" /></div>
  if (!agent) return <div className="page-content"><p>Agent not found</p></div>
  return (
    <>
      <header className="page-header">
        <div className="breadcrumb"><a onClick={() => navigate('/agents')}>Agents</a><span>/</span><span>{agent.name}</span></div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
          <div>
            <h1 className="page-title">{agent.name}</h1>
            <p className="page-subtitle">{agent.description || 'No description'}</p>
          </div>
          <div className="page-actions"><button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button><button className="btn btn-primary" onClick={openEdit}>Edit Agent</button></div>
        </div>
      </header>
      <div className="page-content">
        <div className="detail-grid">
          <div className="detail-section">
            <div className="detail-section-header">🤖 Agent Details</div>
            <div className="detail-section-body">
              <div className="detail-row"><span className="detail-label">Type</span><span className="detail-value" style={{ textTransform: 'capitalize' }}>{agent.agent_type.replace(/_/g, ' ')}</span></div>
              <div className="detail-row"><span className="detail-label">Status</span><span className={`pill ${agent.status === 'active' ? 'green' : agent.status === 'error' ? 'red' : 'gray'}`}>{agent.status}</span></div>
              <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{new Date(agent.created_at).toLocaleString()}</span></div>
            </div>
          </div>
          <div className="detail-section">
            <div className="detail-section-header" style={{ justifyContent: 'space-between' }}>
              <span>📊 Performance Metrics</span>
              <div className="time-range-selector">{TIME_RANGE_OPTIONS.slice(0, 4).map((t: TimeRange) => <button key={t} className={`time-range-btn ${timeRange === t ? 'active' : ''}`} onClick={() => setTimeRange(t)}>{t}</button>)}</div>
            </div>
            <div className="detail-section-body">
              {metrics && (
                <>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px', marginBottom: '20px' }}>
                    <div><div className="stat-label">Executions</div><div style={{ fontSize: '24px', fontWeight: '600' }}>{metrics.execution_count}</div></div>
                    <div><div className="stat-label">Success Rate</div><div style={{ fontSize: '24px', fontWeight: '600' }}>{(metrics.success_rate_percent || 0).toFixed(1)}%</div></div>
                    <div><div className="stat-label">Avg Duration</div><div style={{ fontSize: '24px', fontWeight: '600' }}>{(metrics.avg_duration_ms || 0).toFixed(0)}ms</div></div>
                    <div><div className="stat-label">Failures</div><div style={{ fontSize: '24px', fontWeight: '600' }}>{metrics.failure_count}</div></div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
        {agent.configuration && Object.keys(agent.configuration).length > 0 && (
          <div className="card" style={{ marginTop: '24px' }}>
            <div className="card-header"><span className="card-title">Configuration</span></div>
            <div className="card-body"><pre className="json-view">{JSON.stringify(agent.configuration, null, 2)}</pre></div>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Agent</h2><button className="modal-close" onClick={() => setModalOpen(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name</label><input className="input form-input" value={form.name || ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="input form-input" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Status</label><select className="input form-input" value={form.status || agent.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as AgentUpdate['status'] }))}>{AGENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast info" onClick={() => setToast(null)}>{toast}</div>}
    </>
  )
}
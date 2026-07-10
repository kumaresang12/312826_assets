import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_agent, update_agent } from '../api-client'
import type { Agent, UpdateAgentRequest, AgentStatus } from '../types'
import { AGENT_STATUS_OPTIONS } from '../types'

const AgentDetailPage = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [agent, setAgent] = useState<Agent | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [editForm, setEditForm] = useState<UpdateAgentRequest>({})

  const loadData = async () => {
    if (!id) return
    try {
      setLoading(true)
      setError(null)
      const agentData = await get_agent(id)
      setAgent(agentData)
      setEditForm({
        name: agentData.name,
        status: agentData.status,
        team: agentData.team,
        skills: agentData.skills,
        capacity_score: agentData.capacity_score,
        timezone: agentData.timezone
      })
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [id])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!agent) return
    try {
      const updated = await update_agent(agent.id, editForm)
      setAgent(updated)
      setShowEditModal(false)
      setToast('Agent updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleSkillsChange = (value: string) => {
    const skills = value.split(',').map(s => s.trim()).filter(Boolean)
    setEditForm(prev => ({ ...prev, skills }))
  }

  if (loading) {
    return <div className="loading">Loading agent details...</div>
  }

  if (error) {
    return <div className="error">Error loading agent: {error}</div>
  }

  if (!agent) {
    return <div className="error">Agent not found</div>
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{agent.name}</h1>
          <p style={{ color: 'var(--text-muted)' }}>{agent.email}</p>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button onClick={() => navigate(-1)} className="btn btn-secondary">
            Back to Agents
          </button>
          <button onClick={() => setShowEditModal(true)} className="btn btn-primary">
            Edit Agent
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem' }}>
        <div>
          <div className="card">
            <div className="card-header">
              <h3>Agent Details</h3>
            </div>
            <div className="card-content">
              <div className="detail-grid">
                <div className="detail-field">
                  <div className="detail-label">Name</div>
                  <div className="detail-value">{agent.name}</div>
                </div>
                <div className="detail-field">
                  <div className="detail-label">Email</div>
                  <div className="detail-value">{agent.email}</div>
                </div>
                <div className="detail-field">
                  <div className="detail-label">Status</div>
                  <div className="detail-value">
                    <span className={`badge badge-agent-${agent.status}`}>
                      {agent.status}
                    </span>
                  </div>
                </div>
                <div className="detail-field">
                  <div className="detail-label">Team</div>
                  <div className="detail-value">{agent.team}</div>
                </div>
                <div className="detail-field">
                  <div className="detail-label">Current Workload</div>
                  <div className="detail-value">{agent.current_workload} tickets</div>
                </div>
                <div className="detail-field">
                  <div className="detail-label">Capacity Score</div>
                  <div className="detail-value">{agent.capacity_score}%</div>
                </div>
                <div className="detail-field">
                  <div className="detail-label">Timezone</div>
                  <div className="detail-value">{agent.timezone || 'Not set'}</div>
                </div>
                <div className="detail-field">
                  <div className="detail-label">Created</div>
                  <div className="detail-value">
                    {new Date(agent.created_at).toLocaleString()}
                  </div>
                </div>
                <div className="detail-field">
                  <div className="detail-label">Last Updated</div>
                  <div className="detail-value">
                    {new Date(agent.updated_at).toLocaleString()}
                  </div>
                </div>
                <div className="detail-field" style={{ gridColumn: '1 / -1' }}>
                  <div className="detail-label">Skills</div>
                  <div className="skills-list">
                    {agent.skills.map((skill, index) => (
                      <span key={index} className="skill-tag">{skill}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div>
          <div className="card">
            <div className="card-header">
              <h3>Performance Metrics</h3>
            </div>
            <div className="card-content">
              <div className="detail-grid">
                <div className="detail-field">
                  <div className="detail-label">Workload Status</div>
                  <div className="detail-value">
                    {agent.current_workload === 0 ? (
                      <span style={{ color: 'var(--success)' }}>Available</span>
                    ) : agent.current_workload < 5 ? (
                      <span style={{ color: 'var(--warning)' }}>Light Load</span>
                    ) : (
                      <span style={{ color: 'var(--danger)' }}>Heavy Load</span>
                    )}
                  </div>
                </div>
                <div className="detail-field">
                  <div className="detail-label">Capacity Utilization</div>
                  <div className="detail-value">
                    <div style={{ 
                      width: '100%', 
                      height: '8px', 
                      backgroundColor: 'var(--border)', 
                      borderRadius: '4px',
                      marginTop: '4px'
                    }}>
                      <div style={{
                        width: `${Math.min((agent.current_workload / 10) * 100, 100)}%`,
                        height: '100%',
                        backgroundColor: agent.current_workload > 8 ? 'var(--danger)' : 
                                       agent.current_workload > 5 ? 'var(--warning)' : 'var(--success)',
                        borderRadius: '4px'
                      }} />
                    </div>
                    <div style={{ fontSize: '0.75rem', marginTop: '4px', color: 'var(--text-muted)' }}>
                      {agent.current_workload} / ~10 tickets
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Agent</h3>
              <button onClick={() => setShowEditModal(false)} className="btn btn-secondary">×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-content">
                <div className="form-grid form-grid-cols-2">
                  <div className="form-group">
                    <label className="form-label">Name</label>
                    <input
                      type="text"
                      value={editForm.name || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, name: e.target.value }))}
                      className="form-input"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      value={editForm.status || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, status: e.target.value as AgentStatus }))}
                      className="form-select"
                    >
                      {AGENT_STATUS_OPTIONS.map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Team</label>
                    <input
                      type="text"
                      value={editForm.team || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, team: e.target.value }))}
                      className="form-input"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Capacity Score</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={editForm.capacity_score || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, capacity_score: Number(e.target.value) }))}
                      className="form-input"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Timezone</label>
                    <input
                      type="text"
                      value={editForm.timezone || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, timezone: e.target.value }))}
                      className="form-input"
                    />
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Skills (comma-separated)</label>
                    <input
                      type="text"
                      value={editForm.skills?.join(', ') || ''}
                      onChange={(e) => handleSkillsChange(e.target.value)}
                      className="form-input"
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowEditModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Agent
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}

export default AgentDetailPage
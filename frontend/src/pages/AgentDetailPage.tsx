import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_agent, update_agent } from '../api-client'
import type { AgentResponse, AgentUpdateRequest } from '../types'
import { TICKET_CATEGORY_OPTIONS, AGENT_STATUS_OPTIONS } from '../types'

export default function AgentDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [agent, setAgent] = useState<AgentResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editForm, setEditForm] = useState<AgentUpdateRequest | null>(null)

  useEffect(() => {
    if (id) {
      loadAgent(id)
    }
  }, [id])

  const loadAgent = async (agentId: string) => {
    try {
      setLoading(true)
      const data = await get_agent(agentId)
      setAgent(data)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!agent || !editForm) return
    try {
      const updatedAgent = await update_agent(agent.id, editForm)
      setAgent(updatedAgent)
      setShowEditModal(false)
      setEditForm(null)
      setToast('Agent updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const openEditModal = () => {
    if (!agent) return
    setEditForm({
      name: agent.name,
      category: agent.category,
      tier: agent.tier,
      status: agent.status
    })
    setShowEditModal(true)
  }

  const getStatusIndicator = (status: string) => {
    const dotClass = `status-dot ${status.toLowerCase()}`
    return (
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <span className={dotClass}></span>
        {status}
      </div>
    )
  }

  if (loading) {
    return <div className="loading">Loading agent...</div>
  }

  if (error) {
    return (
      <div className="card">
        <div className="card-body">
          <p>Error loading agent: {error}</p>
          <button className="btn btn-primary" onClick={() => id && loadAgent(id)}>
            Retry
          </button>
        </div>
      </div>
    )
  }

  if (!agent) {
    return (
      <div className="card">
        <div className="card-body">
          <p>Agent not found</p>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Agent Details</h1>
        <div className="actions-bar">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
          <button className="btn btn-primary" onClick={openEditModal}>
            Edit
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">{agent.name}</h3>
        </div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Name</div>
              <div className="detail-value">{agent.name}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Email</div>
              <div className="detail-value">{agent.email}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Category</div>
              <div className="detail-value">{agent.category}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Tier</div>
              <div className="detail-value">Tier {agent.tier}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value">{getStatusIndicator(agent.status)}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Active Tickets</div>
              <div className="detail-value">{agent.active_tickets}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Created</div>
              <div className="detail-value">{new Date(agent.created_at).toLocaleString()}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Updated</div>
              <div className="detail-value">{new Date(agent.updated_at).toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>

      {showEditModal && editForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Agent</h3>
              <button 
                className="modal-close"
                onClick={() => setShowEditModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label>Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.name || ''}
                    onChange={e => setEditForm({...editForm, name: e.target.value})}
                  />
                </div>

                <div className="form-group">
                  <label>Category</label>
                  <select
                    className="form-select"
                    value={editForm.category || ''}
                    onChange={e => setEditForm({...editForm, category: e.target.value as any})}
                  >
                    {TICKET_CATEGORY_OPTIONS.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Tier</label>
                  <select
                    className="form-select"
                    value={editForm.tier || 1}
                    onChange={e => setEditForm({...editForm, tier: Number(e.target.value)})}
                  >
                    <option value={1}>Tier 1</option>
                    <option value={2}>Tier 2</option>
                    <option value={3}>Tier 3</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Status</label>
                  <select
                    className="form-select"
                    value={editForm.status || ''}
                    onChange={e => setEditForm({...editForm, status: e.target.value as any})}
                  >
                    {AGENT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-actions">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setShowEditModal(false)}
                >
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
        <div className="toast">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '10px' }}>×</button>
        </div>
      )}
    </div>
  )
}
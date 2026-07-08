import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_agent, update_agent } from '../api-client'
import type { AgentResponse, AgentUpdateRequest, Tier, Category } from '../types'
import { TIER_OPTIONS, CATEGORY_OPTIONS } from '../types'

export default function AgentDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [agent, setAgent] = useState<AgentResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editForm, setEditForm] = useState<AgentUpdateRequest>({})
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    const loadAgent = async () => {
      if (!id) return
      try {
        const data = await get_agent(id)
        setAgent(data)
      } catch (error) {
        setToast((error as Error).message)
      } finally {
        setLoading(false)
      }
    }
    loadAgent()
  }, [id])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!agent) return
    try {
      const updatedAgent = await update_agent(agent.id, editForm)
      setAgent(updatedAgent)
      setShowEditModal(false)
      setEditForm({})
      setToast('Agent updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const openEditModal = () => {
    if (!agent) return
    setEditForm({
      name: agent.name,
      email: agent.email,
      tier: agent.tier,
      team: agent.team,
      skills: agent.skills,
      max_capacity: agent.max_capacity,
      is_available: agent.is_available
    })
    setShowEditModal(true)
  }

  const handleSkillToggle = (skill: Category) => {
    setEditForm(prev => ({
      ...prev,
      skills: prev.skills?.includes(skill)
        ? prev.skills.filter(s => s !== skill)
        : [...(prev.skills || []), skill]
    }))
  }

  const getCapacityColor = (current: number, max: number) => {
    const ratio = current / max
    if (ratio <= 0.7) return 'capacity-low'
    if (ratio <= 0.9) return 'capacity-medium'
    return 'capacity-high'
  }

  if (loading) {
    return <div className="loading">Loading agent details...</div>
  }

  if (!agent) {
    return <div className="empty-state">Agent not found</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{agent.name}</h1>
        <div className="action-buttons">
          <button className="btn" onClick={() => navigate(-1)}>
            Back
          </button>
          <button className="btn btn-primary" onClick={openEditModal}>
            Edit
          </button>
        </div>
      </div>

      <div className="detail-card">
        <div className="detail-grid">
          <div className="detail-item">
            <span className="detail-label">Name</span>
            <span className="detail-value">{agent.name}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Email</span>
            <span className="detail-value">{agent.email}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Tier</span>
            <span className={`badge badge-${agent.tier.toLowerCase()}`}>
              {agent.tier}
            </span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Team</span>
            <span className="detail-value">{agent.team}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Availability</span>
            <span className={`badge ${agent.is_available ? 'badge-resolved' : 'badge-closed'}`}>
              {agent.is_available ? 'Available' : 'Unavailable'}
            </span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Created</span>
            <span className="detail-value">{new Date(agent.created_at).toLocaleString()}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Last Updated</span>
            <span className="detail-value">{new Date(agent.updated_at).toLocaleString()}</span>
          </div>
        </div>
      </div>

      <div className="detail-card">
        <h3 style={{ marginBottom: '1rem' }}>Capacity</h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <span className="detail-value">{agent.current_tickets}/{agent.max_capacity} tickets</span>
          <div className="capacity-bar" style={{ width: '200px', height: '12px' }}>
            <div
              className={`capacity-fill ${getCapacityColor(agent.current_tickets, agent.max_capacity)}`}
              style={{ width: `${Math.min((agent.current_tickets / agent.max_capacity) * 100, 100)}%` }}
            />
          </div>
          <span className="detail-label">
            {Math.round((agent.current_tickets / agent.max_capacity) * 100)}% utilized
          </span>
        </div>
      </div>

      <div className="detail-card">
        <h3 style={{ marginBottom: '1rem' }}>Skills</h3>
        <div className="skills-list">
          {agent.skills.map(skill => (
            <span key={skill} className="skill-tag">
              {skill.replace(/_/g, ' ')}
            </span>
          ))}
        </div>
      </div>

      {showEditModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Edit Agent</h2>
              <button className="close-btn" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.name || ''}
                    onChange={(e) => setEditForm({...editForm, name: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={editForm.email || ''}
                    onChange={(e) => setEditForm({...editForm, email: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Tier</label>
                  <select
                    className="form-select"
                    value={editForm.tier || ''}
                    onChange={(e) => setEditForm({...editForm, tier: e.target.value as Tier})}
                  >
                    {TIER_OPTIONS.map(tier => (
                      <option key={tier} value={tier}>{tier}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Team</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.team || ''}
                    onChange={(e) => setEditForm({...editForm, team: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Skills</label>
                  <div className="checkbox-group">
                    {CATEGORY_OPTIONS.map(skill => (
                      <div key={skill} className="checkbox-item">
                        <input
                          type="checkbox"
                          id={`edit-skill-${skill}`}
                          checked={editForm.skills?.includes(skill) || false}
                          onChange={() => handleSkillToggle(skill)}
                        />
                        <label htmlFor={`edit-skill-${skill}`}>{skill.replace(/_/g, ' ')}</label>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Max Capacity</label>
                  <input
                    type="number"
                    className="form-input"
                    min="1"
                    max="50"
                    value={editForm.max_capacity || ''}
                    onChange={(e) => setEditForm({...editForm, max_capacity: Number(e.target.value)})}
                  />
                </div>
                <div className="form-checkbox">
                  <input
                    type="checkbox"
                    id="is_available_edit"
                    checked={editForm.is_available || false}
                    onChange={(e) => setEditForm({...editForm, is_available: e.target.checked})}
                  />
                  <label htmlFor="is_available_edit">Available</label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn" onClick={() => setShowEditModal(false)}>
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
        <div className={`toast ${toast.includes('success') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}
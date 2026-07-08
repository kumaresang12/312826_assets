import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_agents, create_agent, update_agent } from '../api-client'
import type { AgentResponse, AgentListParams, AgentCreateRequest, AgentUpdateRequest, Tier, Category } from '../types'
import { TIER_OPTIONS, CATEGORY_OPTIONS } from '../types'

export default function AgentsPage() {
  const navigate = useNavigate()
  const [agents, setAgents] = useState<AgentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<AgentListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [selectedAgent, setSelectedAgent] = useState<AgentResponse | null>(null)
  const [createForm, setCreateForm] = useState<AgentCreateRequest>({
    name: '',
    email: '',
    tier: 'T1',
    team: '',
    skills: [],
    max_capacity: 10,
    is_available: true
  })
  const [editForm, setEditForm] = useState<AgentUpdateRequest>({})
  const [toast, setToast] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  const loadAgents = async () => {
    try {
      const data = await get_agents(filters)
      setAgents(data.agents)
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  useEffect(() => {
    const loadData = async () => {
      setLoading(true)
      await loadAgents()
      setLoading(false)
    }
    loadData()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newAgent = await create_agent(createForm)
      setAgents(prev => [newAgent, ...prev])
      setShowCreateModal(false)
      setCreateForm({
        name: '',
        email: '',
        tier: 'T1',
        team: '',
        skills: [],
        max_capacity: 10,
        is_available: true
      })
      setToast('Agent created successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedAgent) return
    try {
      const updatedAgent = await update_agent(selectedAgent.id, editForm)
      setAgents(prev => prev.map(a => a.id === updatedAgent.id ? updatedAgent : a))
      setShowEditModal(false)
      setSelectedAgent(null)
      setEditForm({})
      setToast('Agent updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleAvailabilityToggle = async (agentId: string, isAvailable: boolean) => {
    setActionLoading(agentId)
    try {
      const updatedAgent = await update_agent(agentId, { is_available: !isAvailable })
      setAgents(prev => prev.map(a => a.id === updatedAgent.id ? updatedAgent : a))
      setToast('Availability updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setActionLoading(null)
    }
  }

  const openEditModal = (agent: AgentResponse) => {
    setSelectedAgent(agent)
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

  const handleSkillToggle = (skill: Category, isCreate = false) => {
    if (isCreate) {
      setCreateForm(prev => ({
        ...prev,
        skills: prev.skills.includes(skill)
          ? prev.skills.filter(s => s !== skill)
          : [...prev.skills, skill]
      }))
    } else {
      setEditForm(prev => ({
        ...prev,
        skills: prev.skills?.includes(skill)
          ? prev.skills.filter(s => s !== skill)
          : [...(prev.skills || []), skill]
      }))
    }
  }

  const getCapacityColor = (current: number, max: number) => {
    const ratio = current / max
    if (ratio <= 0.7) return 'capacity-low'
    if (ratio <= 0.9) return 'capacity-medium'
    return 'capacity-high'
  }

  const columns: Column<AgentResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'tier',
      header: 'Tier',
      render: (value) => (
        <span className={`badge badge-${String(value).toLowerCase()}`}>
          {String(value)}
        </span>
      )
    },
    { key: 'team', header: 'Team' },
    {
      key: 'skills',
      header: 'Skills',
      render: (value) => (
        <div className="skills-list">
          {(value as Category[]).slice(0, 2).map(skill => (
            <span key={skill} className="skill-tag">
              {skill.replace(/_/g, ' ')}
            </span>
          ))}
          {(value as Category[]).length > 2 && (
            <span className="skill-tag">+{(value as Category[]).length - 2} more</span>
          )}
        </div>
      )
    },
    {
      key: 'current_tickets',
      header: 'Capacity',
      render: (value, row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span>{value}/{row.max_capacity}</span>
          <div className="capacity-bar">
            <div
              className={`capacity-fill ${getCapacityColor(Number(value), row.max_capacity)}`}
              style={{ width: `${Math.min((Number(value) / row.max_capacity) * 100, 100)}%` }}
            />
          </div>
        </div>
      )
    },
    {
      key: 'is_available',
      header: 'Available',
      render: (value, row) => (
        <button
          className={`btn btn-sm ${value ? 'btn-primary' : ''}`}
          onClick={() => handleAvailabilityToggle(row.id, Boolean(value))}
          disabled={actionLoading === row.id}
        >
          {actionLoading === row.id ? '...' : value ? 'Available' : 'Unavailable'}
        </button>
      )
    },
    { key: 'email', header: 'Email' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button className="btn btn-sm" onClick={() => navigate(`/agents/${row.id}`)}>
            Details
          </button>
          <button className="btn btn-sm" onClick={() => openEditModal(row)}>
            Edit
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Agents</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + New Agent
        </button>
      </div>

      <div className="filters">
        <div className="filters-grid">
          <div className="form-group">
            <label className="form-label">Tier</label>
            <select
              className="form-select"
              value={filters.tier || ''}
              onChange={(e) => setFilters({...filters, tier: e.target.value || undefined})}
            >
              <option value="">All Tiers</option>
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
              placeholder="Filter by team..."
              value={filters.team || ''}
              onChange={(e) => setFilters({...filters, team: e.target.value || undefined})}
            />
          </div>
          <div className="form-checkbox">
            <input
              type="checkbox"
              id="available"
              checked={filters.available || false}
              onChange={(e) => setFilters({...filters, available: e.target.checked || undefined})}
            />
            <label htmlFor="available">Available Only</label>
          </div>
        </div>
      </div>

      <DataTable
        data={agents}
        columns={columns}
        loading={loading}
        emptyMessage="No agents found"
      />

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Create New Agent</h2>
              <button className="close-btn" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={createForm.name}
                    onChange={(e) => setCreateForm({...createForm, name: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    required
                    value={createForm.email}
                    onChange={(e) => setCreateForm({...createForm, email: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Tier *</label>
                  <select
                    className="form-select"
                    required
                    value={createForm.tier}
                    onChange={(e) => setCreateForm({...createForm, tier: e.target.value as Tier})}
                  >
                    {TIER_OPTIONS.map(tier => (
                      <option key={tier} value={tier}>{tier}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Team *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={createForm.team}
                    onChange={(e) => setCreateForm({...createForm, team: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Skills *</label>
                  <div className="checkbox-group">
                    {CATEGORY_OPTIONS.map(skill => (
                      <div key={skill} className="checkbox-item">
                        <input
                          type="checkbox"
                          id={`skill-${skill}`}
                          checked={createForm.skills.includes(skill)}
                          onChange={() => handleSkillToggle(skill, true)}
                        />
                        <label htmlFor={`skill-${skill}`}>{skill.replace(/_/g, ' ')}</label>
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
                    value={createForm.max_capacity}
                    onChange={(e) => setCreateForm({...createForm, max_capacity: Number(e.target.value)})}
                  />
                </div>
                <div className="form-checkbox">
                  <input
                    type="checkbox"
                    id="is_available_create"
                    checked={createForm.is_available}
                    onChange={(e) => setCreateForm({...createForm, is_available: e.target.checked})}
                  />
                  <label htmlFor="is_available_create">Available</label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Agent
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && selectedAgent && (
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
                          onChange={() => handleSkillToggle(skill, false)}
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
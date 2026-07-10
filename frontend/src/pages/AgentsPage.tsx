import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { get_agents, create_agent, update_agent } from '../api-client'
import DataTable, { Column } from '../components/DataTable'
import type { Agent, AgentListParams, CreateAgentRequest, AgentStatus } from '../types'
import { AGENT_STATUS_OPTIONS } from '../types'

const AgentsPage = () => {
  const [agents, setAgents] = useState<Agent[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingAgent, setEditingAgent] = useState<Agent | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [updating, setUpdating] = useState<string | null>(null)
  const navigate = useNavigate()

  const [filters, setFilters] = useState<AgentListParams>({
    page: 1,
    page_size: 20,
  })

  const [createForm, setCreateForm] = useState<CreateAgentRequest>({
    name: '',
    email: '',
    team: '',
    skills: [],
    capacity_score: 80,
    timezone: 'UTC'
  })

  const loadData = async (filterParams: AgentListParams = filters) => {
    try {
      setLoading(true)
      setError(null)
      const data = await get_agents(filterParams)
      setAgents(data.agents)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (newFilters: Partial<AgentListParams>) => {
    const updatedFilters = { ...filters, ...newFilters, page: 1 }
    setFilters(updatedFilters)
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newAgent = await create_agent(createForm)
      setAgents(prev => [newAgent, ...prev])
      setShowCreateModal(false)
      setCreateForm({
        name: '',
        email: '',
        team: '',
        skills: [],
        capacity_score: 80,
        timezone: 'UTC'
      })
      setToast('Agent created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingAgent) return
    try {
      const updatedAgent = await update_agent(editingAgent.id, editingAgent)
      setAgents(prev => prev.map(a => a.id === updatedAgent.id ? updatedAgent : a))
      setShowEditModal(false)
      setEditingAgent(null)
      setToast('Agent updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleStatusChange = async (agentId: string, status: AgentStatus) => {
    try {
      setUpdating(agentId)
      const updatedAgent = await update_agent(agentId, { status })
      setAgents(prev => prev.map(a => a.id === updatedAgent.id ? updatedAgent : a))
      setToast('Status updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setUpdating(null)
    }
  }

  const handleSkillsChange = (value: string, isCreate: boolean = false) => {
    const skills = value.split(',').map(s => s.trim()).filter(Boolean)
    if (isCreate) {
      setCreateForm(prev => ({ ...prev, skills }))
    } else if (editingAgent) {
      setEditingAgent(prev => prev ? { ...prev, skills } : null)
    }
  }

  const uniqueTeams = [...new Set(agents.map(a => a.team))].filter(Boolean)

  const columns: Column<Agent>[] = [
    {
      key: 'name',
      header: 'Name',
      render: (value, row) => (
        <Link to={`/agents/${row.id}`} style={{ color: 'var(--primary)', textDecoration: 'none' }}>
          {String(value)}
        </Link>
      )
    },
    { key: 'email', header: 'Email' },
    { key: 'team', header: 'Team' },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select 
          value={String(value)}
          onChange={(e) => handleStatusChange(row.id, e.target.value as AgentStatus)}
          disabled={updating === row.id}
          className="form-select"
          style={{ minWidth: '100px' }}
        >
          {AGENT_STATUS_OPTIONS.map(s => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      )
    },
    { 
      key: 'current_workload', 
      header: 'Workload',
      render: (value) => `${value} tickets`
    },
    { 
      key: 'capacity_score', 
      header: 'Capacity',
      render: (value) => `${value}%`
    },
    {
      key: 'skills',
      header: 'Skills',
      render: (value) => (
        <div className="skills-list">
          {(value as string[]).slice(0, 3).map((skill, index) => (
            <span key={index} className="skill-tag">{skill}</span>
          ))}
          {(value as string[]).length > 3 && (
            <span className="skill-tag">+{(value as string[]).length - 3} more</span>
          )}
        </div>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            onClick={() => {
              setEditingAgent(row)
              setShowEditModal(true)
            }}
            className="btn btn-sm btn-secondary"
          >
            Edit
          </button>
          <Link to={`/agents/${row.id}`} className="btn btn-sm btn-primary">
            View Details
          </Link>
        </div>
      )
    },
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Agents</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button onClick={() => loadData()} className="btn btn-secondary">
            Refresh
          </button>
          <button onClick={() => setShowCreateModal(true)} className="btn btn-primary">
            + New Agent
          </button>
        </div>
      </div>

      {error && <div className="error">Error: {error}</div>}

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            value={filters.status || ''}
            onChange={(e) => handleFilterChange({ status: e.target.value as AgentStatus || undefined })}
            className="form-select"
          >
            <option value="">All Statuses</option>
            {AGENT_STATUS_OPTIONS.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Team</label>
          <select
            value={filters.team || ''}
            onChange={(e) => handleFilterChange({ team: e.target.value || undefined })}
            className="form-select"
          >
            <option value="">All Teams</option>
            {uniqueTeams.map(team => (
              <option key={team} value={team}>{team}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Skill</label>
          <input
            type="text"
            value={filters.skill || ''}
            onChange={(e) => handleFilterChange({ skill: e.target.value || undefined })}
            className="form-input"
            placeholder="Search by skill..."
          />
        </div>
      </div>

      <DataTable
        data={agents}
        columns={columns}
        loading={loading}
        emptyMessage="No agents found"
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create New Agent</h3>
              <button onClick={() => setShowCreateModal(false)} className="btn btn-secondary">×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-content">
                <div className="form-grid form-grid-cols-2">
                  <div className="form-group">
                    <label className="form-label">Name *</label>
                    <input
                      type="text"
                      value={createForm.name}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
                      className="form-input"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email *</label>
                    <input
                      type="email"
                      value={createForm.email}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, email: e.target.value }))}
                      className="form-input"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Team *</label>
                    <input
                      type="text"
                      value={createForm.team}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, team: e.target.value }))}
                      className="form-input"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Capacity Score</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={createForm.capacity_score}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, capacity_score: Number(e.target.value) }))}
                      className="form-input"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Timezone</label>
                    <input
                      type="text"
                      value={createForm.timezone}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, timezone: e.target.value }))}
                      className="form-input"
                      placeholder="e.g., UTC, America/New_York"
                    />
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Skills * (comma-separated)</label>
                    <input
                      type="text"
                      value={createForm.skills.join(', ')}
                      onChange={(e) => handleSkillsChange(e.target.value, true)}
                      className="form-input"
                      placeholder="e.g., Technical Support, Billing, JavaScript"
                      required
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn btn-secondary">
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

      {showEditModal && editingAgent && (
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
                      value={editingAgent.name}
                      onChange={(e) => setEditingAgent(prev => prev ? { ...prev, name: e.target.value } : null)}
                      className="form-input"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      value={editingAgent.status}
                      onChange={(e) => setEditingAgent(prev => prev ? { ...prev, status: e.target.value as AgentStatus } : null)}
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
                      value={editingAgent.team}
                      onChange={(e) => setEditingAgent(prev => prev ? { ...prev, team: e.target.value } : null)}
                      className="form-input"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Capacity Score</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={editingAgent.capacity_score}
                      onChange={(e) => setEditingAgent(prev => prev ? { ...prev, capacity_score: Number(e.target.value) } : null)}
                      className="form-input"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Timezone</label>
                    <input
                      type="text"
                      value={editingAgent.timezone || ''}
                      onChange={(e) => setEditingAgent(prev => prev ? { ...prev, timezone: e.target.value } : null)}
                      className="form-input"
                    />
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Skills (comma-separated)</label>
                    <input
                      type="text"
                      value={editingAgent.skills.join(', ')}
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

export default AgentsPage
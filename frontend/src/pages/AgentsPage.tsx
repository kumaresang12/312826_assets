import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable from '../components/DataTable'
import { get_agents, create_agent, update_agent, delete_agent } from '../api-client'
import type { AgentResponse, AgentListParams, AgentRequest, AgentUpdateRequest } from '../types'
import { TICKET_CATEGORY_OPTIONS, AGENT_STATUS_OPTIONS } from '../types'

export default function AgentsPage() {
  const [agents, setAgents] = useState<AgentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [selectedAgent, setSelectedAgent] = useState<AgentResponse | null>(null)
  const [createForm, setCreateForm] = useState<AgentRequest>({
    name: '',
    email: '',
    category: 'Technical',
    tier: 1
  })
  const [editForm, setEditForm] = useState<AgentUpdateRequest | null>(null)
  const [filters, setFilters] = useState<AgentListParams>({})
  const navigate = useNavigate()

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    loadData()
  }, [filters])

  const loadData = async () => {
    try {
      setLoading(true)
      const data = await get_agents(filters)
      setAgents(data.agents)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newAgent = await create_agent(createForm)
      setAgents([newAgent, ...agents])
      setShowCreateModal(false)
      setCreateForm({
        name: '',
        email: '',
        category: 'Technical',
        tier: 1
      })
      setToast('Agent created successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedAgent || !editForm) return
    try {
      const updatedAgent = await update_agent(selectedAgent.id, editForm)
      setAgents(agents.map(a => a.id === selectedAgent.id ? updatedAgent : a))
      setShowEditModal(false)
      setSelectedAgent(null)
      setEditForm(null)
      setToast('Agent updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this agent?')) return
    try {
      await delete_agent(id)
      setAgents(agents.filter(a => a.id !== id))
      setToast('Agent deleted successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const openEditModal = (agent: AgentResponse) => {
    setSelectedAgent(agent)
    setEditForm({
      name: agent.name,
      category: agent.category,
      tier: agent.tier,
      status: agent.status
    })
    setShowEditModal(true)
  }

  const handleFilterChange = (key: keyof AgentListParams, value: any) => {
    setFilters({ ...filters, [key]: value })
  }

  const handleTierChange = (tier: string, checked: boolean) => {
    const current = filters.tier || []
    if (checked) {
      handleFilterChange('tier', [...current, Number(tier)])
    } else {
      handleFilterChange('tier', current.filter(t => t !== Number(tier)))
    }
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

  const columns = [
    {
      key: 'name' as keyof AgentResponse,
      header: 'Name',
      render: (value: any, row: AgentResponse) => (
        <button 
          className="btn btn-sm btn-secondary"
          onClick={() => navigate(`/agents/${row.id}`)}
        >
          {value}
        </button>
      )
    },
    { key: 'email' as keyof AgentResponse, header: 'Email' },
    { key: 'category' as keyof AgentResponse, header: 'Category' },
    { key: 'tier' as keyof AgentResponse, header: 'Tier' },
    {
      key: 'status' as keyof AgentResponse,
      header: 'Status',
      render: (value: any) => getStatusIndicator(value)
    },
    { key: 'active_tickets' as keyof AgentResponse, header: 'Active Tickets' },
    {
      key: 'id' as keyof AgentResponse,
      header: 'Actions',
      render: (value: any, row: AgentResponse) => (
        <div style={{ display: 'flex', gap: '5px' }}>
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => openEditModal(row)}
          >
            Edit
          </button>
          <button
            className="btn btn-sm btn-danger"
            onClick={() => handleDelete(row.id)}
          >
            Delete
          </button>
        </div>
      )
    }
  ]

  if (loading) {
    return <div className="loading">Loading agents...</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Agents</h1>
        <button 
          className="btn btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + New Agent
        </button>
      </div>

      <div className="filters">
        <div className="filters-grid">
          <div className="filter-group">
            <label className="filter-label">Category</label>
            <select
              className="form-select"
              value={filters.category || ''}
              onChange={e => handleFilterChange('category', e.target.value || undefined)}
            >
              <option value="">All</option>
              {TICKET_CATEGORY_OPTIONS.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select
              className="form-select"
              value={filters.status || ''}
              onChange={e => handleFilterChange('status', e.target.value || undefined)}
            >
              <option value="">All</option>
              {AGENT_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label className="filter-label">Tier</label>
            <div className="checkbox-group">
              {[1, 2, 3].map(tier => (
                <div key={tier} className="checkbox-item">
                  <input
                    type="checkbox"
                    id={`tier-${tier}`}
                    checked={(filters.tier || []).includes(tier)}
                    onChange={e => handleTierChange(String(tier), e.target.checked)}
                  />
                  <label htmlFor={`tier-${tier}`}>Tier {tier}</label>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="card">
          <div className="card-body">
            <p>Error: {error}</p>
            <button className="btn btn-primary" onClick={loadData}>
              Retry
            </button>
          </div>
        </div>
      )}

      <DataTable data={agents} columns={columns} />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Create New Agent</h3>
              <button 
                className="modal-close"
                onClick={() => setShowCreateModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group required">
                  <label>Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.name}
                    onChange={e => setCreateForm({...createForm, name: e.target.value})}
                    required
                  />
                </div>

                <div className="form-group required">
                  <label>Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={createForm.email}
                    onChange={e => setCreateForm({...createForm, email: e.target.value})}
                    required
                  />
                </div>

                <div className="form-group required">
                  <label>Category</label>
                  <select
                    className="form-select"
                    value={createForm.category}
                    onChange={e => setCreateForm({...createForm, category: e.target.value as any})}
                    required
                  >
                    {TICKET_CATEGORY_OPTIONS.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group required">
                  <label>Tier</label>
                  <select
                    className="form-select"
                    value={createForm.tier}
                    onChange={e => setCreateForm({...createForm, tier: Number(e.target.value)})}
                    required
                  >
                    <option value={1}>Tier 1</option>
                    <option value={2}>Tier 2</option>
                    <option value={3}>Tier 3</option>
                  </select>
                </div>
              </div>
              <div className="form-actions">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setShowCreateModal(false)}
                >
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
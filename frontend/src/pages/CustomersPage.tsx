import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_customers, create_customer, update_customer, get_agents } from '../api-client'
import type { CustomerResponse, CustomerListParams, CustomerCreateRequest, CustomerUpdateRequest, CustomerTier, AgentResponse } from '../types'
import { CUSTOMER_TIER_OPTIONS } from '../types'

export default function CustomersPage() {
  const navigate = useNavigate()
  const [customers, setCustomers] = useState<CustomerResponse[]>([])
  const [agents, setAgents] = useState<AgentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<CustomerListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerResponse | null>(null)
  const [createForm, setCreateForm] = useState<CustomerCreateRequest>({
    name: '',
    email: '',
    tier: 'basic'
  })
  const [editForm, setEditForm] = useState<CustomerUpdateRequest>({})
  const [toast, setToast] = useState<string | null>(null)

  const loadCustomers = async () => {
    try {
      const data = await get_customers(filters)
      setCustomers(data.customers)
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const loadAgents = async () => {
    try {
      const data = await get_agents()
      setAgents(data.agents)
    } catch (error) {
      console.error('Failed to load agents:', error)
    }
  }

  useEffect(() => {
    const loadData = async () => {
      setLoading(true)
      await Promise.all([loadCustomers(), loadAgents()])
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
      const newCustomer = await create_customer(createForm)
      setCustomers(prev => [newCustomer, ...prev])
      setShowCreateModal(false)
      setCreateForm({
        name: '',
        email: '',
        tier: 'basic'
      })
      setToast('Customer created successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedCustomer) return
    try {
      const updatedCustomer = await update_customer(selectedCustomer.id, editForm)
      setCustomers(prev => prev.map(c => c.id === updatedCustomer.id ? updatedCustomer : c))
      setShowEditModal(false)
      setSelectedCustomer(null)
      setEditForm({})
      setToast('Customer updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const openEditModal = (customer: CustomerResponse) => {
    setSelectedCustomer(customer)
    setEditForm({
      name: customer.name,
      email: customer.email,
      phone: customer.phone || '',
      company: customer.company || '',
      tier: customer.tier,
      account_manager_id: customer.account_manager_id
    })
    setShowEditModal(true)
  }

  const getAccountManagerName = (managerId: string | null) => {
    if (!managerId) return 'None'
    const manager = agents.find(a => a.id === managerId)
    return manager?.name || 'Unknown'
  }

  const columns: Column<CustomerResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'company', header: 'Company' },
    {
      key: 'tier',
      header: 'Tier',
      render: (value) => (
        <span className={`badge badge-${value}`}>
          {String(value)}
        </span>
      )
    },
    { key: 'total_tickets', header: 'Total Tickets' },
    { key: 'email', header: 'Email' },
    {
      key: 'account_manager_id',
      header: 'Account Manager',
      render: (value) => getAccountManagerName(value as string | null)
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button className="btn btn-sm" onClick={() => navigate(`/customers/${row.id}`)}>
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
        <h1 className="page-title">Customers</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + New Customer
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
              {CUSTOMER_TIER_OPTIONS.map(tier => (
                <option key={tier} value={tier}>{tier}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Search</label>
            <input
              type="text"
              className="form-input"
              placeholder="Search name, email, company..."
              value={filters.search || ''}
              onChange={(e) => setFilters({...filters, search: e.target.value || undefined})}
            />
          </div>
        </div>
      </div>

      <DataTable
        data={customers}
        columns={columns}
        loading={loading}
        emptyMessage="No customers found"
      />

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Create New Customer</h2>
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
                  <label className="form-label">Phone</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.phone || ''}
                    onChange={(e) => setCreateForm({...createForm, phone: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Company</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.company || ''}
                    onChange={(e) => setCreateForm({...createForm, company: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Tier *</label>
                  <select
                    className="form-select"
                    required
                    value={createForm.tier}
                    onChange={(e) => setCreateForm({...createForm, tier: e.target.value as CustomerTier})}
                  >
                    {CUSTOMER_TIER_OPTIONS.map(tier => (
                      <option key={tier} value={tier}>{tier}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Account Manager</label>
                  <select
                    className="form-select"
                    value={createForm.account_manager_id || ''}
                    onChange={(e) => setCreateForm({...createForm, account_manager_id: e.target.value || null})}
                  >
                    <option value="">None</option>
                    {agents.map(agent => (
                      <option key={agent.id} value={agent.id}>
                        {agent.name} ({agent.tier})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && selectedCustomer && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Edit Customer</h2>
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
                  <label className="form-label">Phone</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.phone || ''}
                    onChange={(e) => setEditForm({...editForm, phone: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Company</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.company || ''}
                    onChange={(e) => setEditForm({...editForm, company: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Tier</label>
                  <select
                    className="form-select"
                    value={editForm.tier || ''}
                    onChange={(e) => setEditForm({...editForm, tier: e.target.value as CustomerTier})}
                  >
                    {CUSTOMER_TIER_OPTIONS.map(tier => (
                      <option key={tier} value={tier}>{tier}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Account Manager</label>
                  <select
                    className="form-select"
                    value={editForm.account_manager_id || ''}
                    onChange={(e) => setEditForm({...editForm, account_manager_id: e.target.value || null})}
                  >
                    <option value="">None</option>
                    {agents.map(agent => (
                      <option key={agent.id} value={agent.id}>
                        {agent.name} ({agent.tier})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Customer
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
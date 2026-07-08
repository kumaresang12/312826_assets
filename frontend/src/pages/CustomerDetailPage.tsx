import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_customer, update_customer, get_agents } from '../api-client'
import type { CustomerResponse, CustomerUpdateRequest, CustomerTier, AgentResponse } from '../types'
import { CUSTOMER_TIER_OPTIONS } from '../types'

export default function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [customer, setCustomer] = useState<CustomerResponse | null>(null)
  const [agents, setAgents] = useState<AgentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editForm, setEditForm] = useState<CustomerUpdateRequest>({})
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    const loadData = async () => {
      if (!id) return
      try {
        const [customerData, agentsData] = await Promise.all([
          get_customer(id),
          get_agents()
        ])
        setCustomer(customerData)
        setAgents(agentsData.agents)
      } catch (error) {
        setToast((error as Error).message)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [id])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!customer) return
    try {
      const updatedCustomer = await update_customer(customer.id, editForm)
      setCustomer(updatedCustomer)
      setShowEditModal(false)
      setEditForm({})
      setToast('Customer updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const openEditModal = () => {
    if (!customer) return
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

  if (loading) {
    return <div className="loading">Loading customer details...</div>
  }

  if (!customer) {
    return <div className="empty-state">Customer not found</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{customer.name}</h1>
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
            <span className="detail-value">{customer.name}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Email</span>
            <span className="detail-value">{customer.email}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Phone</span>
            <span className="detail-value">{customer.phone || 'Not provided'}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Company</span>
            <span className="detail-value">{customer.company || 'Not provided'}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Tier</span>
            <span className={`badge badge-${customer.tier}`}>
              {customer.tier}
            </span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Account Manager</span>
            <span className="detail-value">{getAccountManagerName(customer.account_manager_id)}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Total Tickets</span>
            <span className="detail-value">{customer.total_tickets}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Created</span>
            <span className="detail-value">{new Date(customer.created_at).toLocaleString()}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Last Updated</span>
            <span className="detail-value">{new Date(customer.updated_at).toLocaleString()}</span>
          </div>
        </div>
      </div>

      {showEditModal && (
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
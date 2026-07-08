import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_ticket, update_ticket } from '../api-client'
import type { TicketResponse, TicketUpdateRequest } from '../types'
import { STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types'

export default function TicketDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [ticket, setTicket] = useState<TicketResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editForm, setEditForm] = useState<TicketUpdateRequest>({})
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    const loadTicket = async () => {
      if (!id) return
      try {
        const data = await get_ticket(id)
        setTicket(data)
      } catch (error) {
        setToast((error as Error).message)
      } finally {
        setLoading(false)
      }
    }
    loadTicket()
  }, [id])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!ticket) return
    try {
      const updatedTicket = await update_ticket(ticket.id, editForm)
      setTicket(updatedTicket)
      setShowEditModal(false)
      setEditForm({})
      setToast('Ticket updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const openEditModal = () => {
    if (!ticket) return
    setEditForm({
      title: ticket.title,
      description: ticket.description,
      status: ticket.status,
      priority: ticket.priority,
      resolution_notes: ticket.resolution_notes || '',
      internal_notes: ticket.internal_notes || ''
    })
    setShowEditModal(true)
  }

  if (loading) {
    return <div className="loading">Loading ticket details...</div>
  }

  if (!ticket) {
    return <div className="empty-state">Ticket not found</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Ticket #{ticket.ticket_number}</h1>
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
            <span className="detail-label">Title</span>
            <span className="detail-value">{ticket.title}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Status</span>
            <span className={`badge badge-${ticket.status}`}>
              {ticket.status.replace('_', ' ')}
            </span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Priority</span>
            <span className={`badge badge-${ticket.priority.toLowerCase()}`}>
              {ticket.priority}
            </span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Category</span>
            <span className="detail-value">{ticket.category.replace(/_/g, ' ')}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Channel</span>
            <span className="detail-value">{ticket.channel.replace('_', ' ')}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Tier</span>
            <span className={`badge badge-${ticket.tier.toLowerCase()}`}>
              {ticket.tier}
            </span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Created</span>
            <span className="detail-value">{new Date(ticket.created_at).toLocaleString()}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Updated</span>
            <span className="detail-value">{new Date(ticket.updated_at).toLocaleString()}</span>
          </div>
          {ticket.sla_resolution_due && (
            <div className="detail-item">
              <span className="detail-label">SLA Due</span>
              <span className={`detail-value ${ticket.sla_breached ? 'sla-warning' : ''}`}>
                {new Date(ticket.sla_resolution_due).toLocaleString()}
                {ticket.sla_breached && ' ⚠️ BREACHED'}
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="detail-card">
        <h3 style={{ marginBottom: '1rem' }}>Description</h3>
        <p className="detail-value">{ticket.description}</p>
      </div>

      {ticket.phone_number && (
        <div className="detail-card">
          <h3 style={{ marginBottom: '1rem' }}>Contact Information</h3>
          <div className="detail-grid">
            <div className="detail-item">
              <span className="detail-label">Phone Number</span>
              <span className="detail-value">{ticket.phone_number}</span>
            </div>
          </div>
        </div>
      )}

      {ticket.email_address && (
        <div className="detail-card">
          <h3 style={{ marginBottom: '1rem' }}>Contact Information</h3>
          <div className="detail-grid">
            <div className="detail-item">
              <span className="detail-label">Email Address</span>
              <span className="detail-value">{ticket.email_address}</span>
            </div>
          </div>
        </div>
      )}

      {ticket.resolution_notes && (
        <div className="detail-card">
          <h3 style={{ marginBottom: '1rem' }}>Resolution Notes</h3>
          <p className="detail-value">{ticket.resolution_notes}</p>
        </div>
      )}

      {ticket.internal_notes && (
        <div className="detail-card">
          <h3 style={{ marginBottom: '1rem' }}>Internal Notes</h3>
          <p className="detail-value">{ticket.internal_notes}</p>
        </div>
      )}

      {showEditModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Edit Ticket</h2>
              <button className="close-btn" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.title || ''}
                    onChange={(e) => setEditForm({...editForm, title: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.description || ''}
                    onChange={(e) => setEditForm({...editForm, description: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm({...editForm, status: e.target.value as any})}
                  >
                    {STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select
                    className="form-select"
                    value={editForm.priority || ''}
                    onChange={(e) => setEditForm({...editForm, priority: e.target.value as any})}
                  >
                    {PRIORITY_OPTIONS.map(priority => (
                      <option key={priority} value={priority}>{priority}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Resolution Notes</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.resolution_notes || ''}
                    onChange={(e) => setEditForm({...editForm, resolution_notes: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Internal Notes</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.internal_notes || ''}
                    onChange={(e) => setEditForm({...editForm, internal_notes: e.target.value})}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Ticket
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
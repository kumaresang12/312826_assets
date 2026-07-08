import { useState, useEffect } from 'react'
import type { SupportTicketResponse, CreateSupportTicketInput, SupportStatus, SupportCategory } from '../types'
import { SUPPORT_STATUS_OPTIONS, SUPPORT_CATEGORY_OPTIONS } from '../types'
import { get_support_tickets, create_support_ticket } from '../api-client'
import DataTable, { Column } from '../components/DataTable'

export default function SupportTicketsPage() {
  const [tickets, setTickets] = useState<SupportTicketResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [expandedTicket, setExpandedTicket] = useState<string | null>(null)
  const [filters, setFilters] = useState({
    customer_id: 'sample-customer-id', // In real app, this would come from auth
    status: undefined as SupportStatus | undefined
  })
  const [formData, setFormData] = useState<CreateSupportTicketInput>({
    customer_id: 'sample-customer-id',
    subject: '',
    description: '',
    category: 'other'
  })
  const [toast, setToast] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    loadTickets()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadTickets = async () => {
    try {
      setLoading(true)
      const ticketList = await get_support_tickets(filters)
      setTickets(ticketList)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setSubmitting(true)
      const ticket = await create_support_ticket(formData)
      setTickets(prev => [...prev, ticket])
      setShowCreateModal(false)
      setFormData({
        customer_id: 'sample-customer-id',
        subject: '',
        description: '',
        category: 'other'
      })
      setToast('Support ticket created successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const toggleExpanded = (ticketId: string) => {
    setExpandedTicket(expandedTicket === ticketId ? null : ticketId)
  }

  const columns: Column<SupportTicketResponse>[] = [
    { key: 'ticket_number', header: 'Ticket #' },
    { key: 'subject', header: 'Subject' },
    { 
      key: 'category', 
      header: 'Category',
      render: (value) => String(value).replace('_', ' ')
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`badge badge-${value}`}>
          {String(value).replace('_', ' ')}
        </span>
      )
    },
    { 
      key: 'created_at', 
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, ticket) => (
        <button
          onClick={() => toggleExpanded(ticket.id)}
          className="btn btn-sm btn-secondary"
        >
          {expandedTicket === ticket.id ? 'Collapse' : 'View Details'}
        </button>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Support Tickets</h1>
        <p className="page-subtitle">Get help with your account and applications</p>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters(prev => ({ 
              ...prev, 
              status: e.target.value as SupportStatus || undefined 
            }))}
          >
            <option value="">All Statuses</option>
            {SUPPORT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>
                {status.replace('_', ' ')}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Support Tickets</h2>
          <button 
            onClick={() => setShowCreateModal(true)}
            className="btn"
          >
            Create Ticket
          </button>
        </div>
        <div className="card-content">
          <DataTable
            data={tickets}
            columns={columns}
            loading={loading}
            emptyMessage="No support tickets found."
          />

          {expandedTicket && (
            <div style={{ 
              marginTop: '1rem', 
              padding: '1.5rem', 
              background: 'var(--background)', 
              borderRadius: '0.75rem',
              border: '1px solid var(--border)'
            }}>
              {tickets.map(ticket => 
                ticket.id === expandedTicket ? (
                  <div key={ticket.id}>
                    <h4 style={{ marginBottom: '1rem' }}>
                      {ticket.subject}
                    </h4>
                    <p style={{ 
                      lineHeight: '1.6', 
                      whiteSpace: 'pre-wrap',
                      marginBottom: '1rem'
                    }}>
                      {ticket.description}
                    </p>
                    <div style={{ display: 'flex', gap: '2rem', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                      <span>Ticket: {ticket.ticket_number}</span>
                      <span>Category: {ticket.category.replace('_', ' ')}</span>
                      <span>Created: {new Date(ticket.created_at).toLocaleDateString()}</span>
                      <span>Updated: {new Date(ticket.updated_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                ) : null
              )}
            </div>
          )}
        </div>
      </div>

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Create Support Ticket</h3>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Subject *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.subject}
                    onChange={(e) => setFormData(prev => ({ ...prev, subject: e.target.value }))}
                    placeholder="Brief description of your issue"
                    maxLength={200}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Category *</label>
                  <select
                    className="form-select"
                    value={formData.category}
                    onChange={(e) => setFormData(prev => ({ 
                      ...prev, 
                      category: e.target.value as SupportCategory 
                    }))}
                    required
                  >
                    {SUPPORT_CATEGORY_OPTIONS.map(category => (
                      <option key={category} value={category}>
                        {category.replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Description *</label>
                  <textarea
                    className="form-textarea"
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Please provide detailed information about your issue"
                    maxLength={2000}
                    rows={6}
                    required
                    style={{ minHeight: '150px' }}
                  />
                  <div style={{ 
                    fontSize: '0.875rem', 
                    color: 'var(--text-muted)', 
                    textAlign: 'right',
                    marginTop: '0.25rem'
                  }}>
                    {formData.description.length}/2000 characters
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  onClick={() => setShowCreateModal(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn"
                  disabled={submitting}
                >
                  {submitting ? 'Creating...' : 'Create Ticket'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}
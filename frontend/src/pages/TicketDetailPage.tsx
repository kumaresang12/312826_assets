import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_ticket, update_ticket } from '../api-client';
import type { TicketResponse, UpdateTicketRequest } from '../types';
import { STATUS_OPTIONS } from '../types';

export default function TicketDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [ticket, setTicket] = useState<TicketResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<UpdateTicketRequest | null>(null);

  useEffect(() => {
    if (id) {
      loadTicket();
    }
  }, [id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadTicket = async () => {
    if (!id) return;
    
    try {
      setLoading(true);
      const response = await get_ticket(id);
      setTicket(response);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleEditTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticket || !editForm || !id) return;

    try {
      const updatedTicket = await update_ticket(id, editForm);
      setTicket(updatedTicket);
      setShowEditModal(false);
      setEditForm(null);
      setToast('Ticket updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openEditModal = () => {
    if (!ticket) return;
    setEditForm({
      title: ticket.title,
      description: ticket.description,
      status: ticket.status,
      resolution: ticket.resolution,
      assigned_to: ticket.assigned_to
    });
    setShowEditModal(true);
  };

  if (loading) {
    return <div className="loading">Loading ticket...</div>;
  }

  if (error) {
    return <div className="error">{error}</div>;
  }

  if (!ticket) {
    return <div className="error">Ticket not found</div>;
  }

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <div className="card-title">Ticket #{ticket.ticket_number}</div>
          <div className="actions">
            <button className="btn btn-secondary" onClick={() => navigate(-1)}>
              Back
            </button>
            <button className="btn btn-primary" onClick={openEditModal}>
              Edit
            </button>
          </div>
        </div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-field">
              <div className="detail-label">Title</div>
              <div className="detail-value">{ticket.title}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Status</div>
              <div className="detail-value">
                <span className={`badge badge-${ticket.status}`}>{ticket.status}</span>
              </div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Priority</div>
              <div className="detail-value">
                <span className={`badge badge-${ticket.priority.toLowerCase()}`}>{ticket.priority}</span>
              </div>
            </div>
            <div className="detail-field">
              <div className="detail-label">SLA Status</div>
              <div className="detail-value">
                <div className={`sla-indicator sla-${ticket.sla_status}`}>
                  <div className="sla-dot"></div>
                  {ticket.sla_status.replace('_', ' ')}
                </div>
              </div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Customer</div>
              <div className="detail-value">{ticket.customer_name}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Customer Tier</div>
              <div className="detail-value">
                <span className={`badge badge-${ticket.customer_tier}`}>{ticket.customer_tier}</span>
              </div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Assigned Agent</div>
              <div className="detail-value">{ticket.assigned_agent_name || 'Unassigned'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Severity</div>
              <div className="detail-value">{ticket.severity}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Impact</div>
              <div className="detail-value">{ticket.impact}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Channel</div>
              <div className="detail-value">{ticket.channel}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Created</div>
              <div className="detail-value">{new Date(ticket.created_at).toLocaleString()}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Updated</div>
              <div className="detail-value">{new Date(ticket.updated_at).toLocaleString()}</div>
            </div>
            {ticket.sla_breach_at && (
              <div className="detail-field">
                <div className="detail-label">SLA Breach</div>
                <div className="detail-value">{new Date(ticket.sla_breach_at).toLocaleString()}</div>
              </div>
            )}
          </div>

          <div className="detail-field" style={{ gridColumn: '1 / -1' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value" style={{ whiteSpace: 'pre-wrap' }}>{ticket.description}</div>
          </div>

          {ticket.resolution && (
            <div className="detail-field" style={{ gridColumn: '1 / -1' }}>
              <div className="detail-label">Resolution</div>
              <div className="detail-value" style={{ whiteSpace: 'pre-wrap' }}>{ticket.resolution}</div>
            </div>
          )}

          {ticket.attachments && ticket.attachments.length > 0 && (
            <div className="detail-field" style={{ gridColumn: '1 / -1' }}>
              <div className="detail-label">Attachments</div>
              <div className="detail-value">
                {ticket.attachments.map((attachment, index) => (
                  <div key={index}>{attachment}</div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {showEditModal && editForm && (
        <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && setShowEditModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">Edit Ticket</div>
              <button onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditTicket}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.title || ''}
                    onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.description || ''}
                    onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value as UpdateTicketRequest['status'] })}
                  >
                    {STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Resolution</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.resolution || ''}
                    onChange={(e) => setEditForm({ ...editForm, resolution: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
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
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}
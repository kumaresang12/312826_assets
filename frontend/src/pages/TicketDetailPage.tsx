import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_ticket, update_ticket, escalate_ticket } from '../api-client';
import type { TicketResponse, TicketUpdateRequest, Priority, TicketStatus } from '../types';
import { PRIORITY_OPTIONS, TICKET_STATUS_OPTIONS } from '../types';

export default function TicketDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [ticket, setTicket] = useState<TicketResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showEscalateModal, setShowEscalateModal] = useState(false);
  const [editForm, setEditForm] = useState<TicketUpdateRequest | null>(null);
  const [escalateForm, setEscalateForm] = useState({ reason: '', notes: '' });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadTicket = async () => {
    if (!id) return;
    try {
      setError(null);
      const data = await get_ticket(id);
      setTicket(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTicket();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleEditClick = () => {
    if (!ticket) return;
    setEditForm({
      status: ticket.status,
      assigned_team: ticket.assigned_team,
      assigned_agent: ticket.assigned_agent,
      priority: ticket.priority,
      resolution_notes: ticket.resolution_notes,
      internal_notes: ticket.internal_notes
    });
    setShowEditModal(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticket || !editForm) return;
    setSubmitting(true);
    try {
      const updated = await update_ticket(ticket.id, editForm);
      setTicket(updated);
      setShowEditModal(false);
      setEditForm(null);
      setToast('Ticket updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEscalateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticket) return;
    setSubmitting(true);
    try {
      const updated = await escalate_ticket(ticket.id, escalateForm);
      setTicket(updated);
      setShowEscalateModal(false);
      setEscalateForm({ reason: '', notes: '' });
      setToast('Ticket escalated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const formatDateTime = (dateStr: string) => {
    if (!dateStr) return 'Not set';
    const date = new Date(dateStr);
    const now = new Date();
    const isOverdue = date < now;
    const formatted = date.toLocaleString();
    return isOverdue ? `⚠️ ${formatted} (OVERDUE)` : formatted;
  };

  if (loading) return <div className="loading">Loading ticket details...</div>;
  if (error) return <div className="error">Error: {error}</div>;
  if (!ticket) return <div className="error">Ticket not found</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Ticket {ticket.ticket_number}</h1>
        <p className="page-description">{ticket.issue_summary}</p>
      </div>

      <div className="page-actions">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>
          ← Back
        </button>
        <button className="btn btn-secondary" onClick={handleEditClick}>
          Edit
        </button>
        <button className="btn btn-primary" onClick={() => setShowEscalateModal(true)}>
          Escalate
        </button>
      </div>

      <div className="detail-grid">
        <div className="detail-section">
          <h3 className="detail-section-title">Ticket Information</h3>
          <div className="detail-item">
            <div className="detail-label">Ticket Number</div>
            <div className="detail-value">{ticket.ticket_number}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value">
              <span className={`pill pill-${ticket.status}`}>
                {ticket.status.replace('_', ' ')}
              </span>
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Priority</div>
            <div className="detail-value">
              <span className={`pill pill-${ticket.priority.toLowerCase()}`}>
                {ticket.priority}
              </span>
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Product Category</div>
            <div className="detail-value">{ticket.product_category}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Escalation Level</div>
            <div className="detail-value">{ticket.escalation_level}</div>
          </div>
        </div>

        <div className="detail-section">
          <h3 className="detail-section-title">Customer Information</h3>
          <div className="detail-item">
            <div className="detail-label">Customer</div>
            <div className="detail-value">{ticket.customer_name}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Customer Tier</div>
            <div className="detail-value">
              <span className={`pill pill-${ticket.customer_tier.toLowerCase()}`}>
                {ticket.customer_tier}
              </span>
            </div>
          </div>
        </div>

        <div className="detail-section">
          <h3 className="detail-section-title">Assignment</h3>
          <div className="detail-item">
            <div className="detail-label">Assigned Team</div>
            <div className="detail-value">{ticket.assigned_team || 'Unassigned'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Assigned Agent</div>
            <div className="detail-value">{ticket.assigned_agent || 'Unassigned'}</div>
          </div>
        </div>

        <div className="detail-section">
          <h3 className="detail-section-title">SLA Information</h3>
          <div className="detail-item">
            <div className="detail-label">Response Due</div>
            <div className="detail-value" style={{ color: ticket.sla_response_breached ? 'var(--danger)' : 'inherit' }}>
              {formatDateTime(ticket.sla_response_due)}
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Resolution Due</div>
            <div className="detail-value" style={{ color: ticket.sla_resolution_breached ? 'var(--danger)' : 'inherit' }}>
              {formatDateTime(ticket.sla_resolution_due)}
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '24px', marginTop: '24px' }}>
        <div className="detail-section">
          <h3 className="detail-section-title">Issue Details</h3>
          <div className="detail-item">
            <div className="detail-label">Issue Summary</div>
            <div className="detail-value">{ticket.issue_summary}</div>
          </div>
          {ticket.description && (
            <div className="detail-item">
              <div className="detail-label">Description</div>
              <div className="detail-value" style={{ whiteSpace: 'pre-wrap' }}>
                {ticket.description}
              </div>
            </div>
          )}
          <div className="detail-item">
            <div className="detail-label">Affected Users</div>
            <div className="detail-value">{ticket.affected_users_count || 0}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Revenue Impact (per hour)</div>
            <div className="detail-value">
              {ticket.revenue_impact_per_hour ? `$${ticket.revenue_impact_per_hour.toLocaleString()}` : 'Not specified'}
            </div>
          </div>
        </div>

        {(ticket.resolution_notes || ticket.internal_notes) && (
          <div className="detail-section">
            <h3 className="detail-section-title">Notes</h3>
            {ticket.resolution_notes && (
              <div className="detail-item">
                <div className="detail-label">Resolution Notes</div>
                <div className="detail-value" style={{ whiteSpace: 'pre-wrap' }}>
                  {ticket.resolution_notes}
                </div>
              </div>
            )}
            {ticket.internal_notes && (
              <div className="detail-item">
                <div className="detail-label">Internal Notes</div>
                <div className="detail-value" style={{ whiteSpace: 'pre-wrap' }}>
                  {ticket.internal_notes}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="detail-section" style={{ marginTop: '24px' }}>
        <h3 className="detail-section-title">Timestamps</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
          <div className="detail-item">
            <div className="detail-label">Created At</div>
            <div className="detail-value">{new Date(ticket.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated At</div>
            <div className="detail-value">{new Date(ticket.updated_at).toLocaleString()}</div>
          </div>
        </div>
      </div>

      {showEditModal && editForm && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit Ticket</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select 
                  className="form-select"
                  value={editForm.status || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev!, status: e.target.value as TicketStatus || undefined }))}
                >
                  <option value="">Select status</option>
                  {TICKET_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assigned Team</label>
                <input 
                  type="text" 
                  className="form-input"
                  maxLength={100}
                  value={editForm.assigned_team || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev!, assigned_team: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Assigned Agent</label>
                <input 
                  type="text" 
                  className="form-input"
                  maxLength={100}
                  value={editForm.assigned_agent || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev!, assigned_agent: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select 
                  className="form-select"
                  value={editForm.priority || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev!, priority: e.target.value as Priority || undefined }))}
                >
                  <option value="">Select priority</option>
                  {PRIORITY_OPTIONS.map(priority => (
                    <option key={priority} value={priority}>{priority}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Resolution Notes</label>
                <textarea 
                  className="form-textarea"
                  maxLength={2000}
                  value={editForm.resolution_notes || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev!, resolution_notes: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Internal Notes</label>
                <textarea 
                  className="form-textarea"
                  maxLength={2000}
                  value={editForm.internal_notes || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev!, internal_notes: e.target.value }))}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Updating...' : 'Update Ticket'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEscalateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Escalate Ticket</h3>
              <button className="modal-close" onClick={() => setShowEscalateModal(false)}>×</button>
            </div>
            <form onSubmit={handleEscalateSubmit}>
              <div className="form-group">
                <label className="form-label">Reason *</label>
                <textarea 
                  className="form-textarea"
                  required
                  maxLength={500}
                  value={escalateForm.reason}
                  onChange={(e) => setEscalateForm(prev => ({ ...prev, reason: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Additional Notes</label>
                <textarea 
                  className="form-textarea"
                  maxLength={1000}
                  value={escalateForm.notes}
                  onChange={(e) => setEscalateForm(prev => ({ ...prev, notes: e.target.value }))}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEscalateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-danger" disabled={submitting}>
                  {submitting ? 'Escalating...' : 'Escalate Ticket'}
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
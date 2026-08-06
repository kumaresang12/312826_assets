import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_ticket, escalate_ticket } from '../api-client';
import type { TicketResponse } from '../types';
import { ESCALATION_TIER_OPTIONS } from '../types';

export default function EscalatePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [ticket, setTicket] = useState<TicketResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [escalating, setEscalating] = useState(false);
  const [reason, setReason] = useState('');
  const [targetTier, setTargetTier] = useState<'L2' | 'L3'>('L2');

  useEffect(() => {
    const loadTicket = async () => {
      if (!id) return;
      
      try {
        setLoading(true);
        const ticketData = await get_ticket(id);
        setTicket(ticketData);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };

    loadTicket();
  }, [id]);

  const handleEscalate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticket) return;
    
    try {
      setEscalating(true);
      await escalate_ticket(ticket.id, { reason, target_tier: targetTier });
      navigate('/tickets');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setEscalating(false);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">Error: {error}</div>;
  if (!ticket) return <div className="error">Ticket not found</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Escalate Ticket</h1>
        <p className="page-subtitle">#{ticket.ticket_number} - {ticket.subject}</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Ticket Details</h2>
        </div>
        <div className="card-content">
          <div style={{ marginBottom: '1rem' }}>
            <strong>Priority:</strong> <span className={`badge badge-priority-${ticket.priority.toLowerCase()}`}>{ticket.priority}</span>
          </div>
          <div style={{ marginBottom: '1rem' }}>
            <strong>Current Status:</strong> <span className={`badge badge-status-${ticket.status.toLowerCase()}`}>{ticket.status}</span>
          </div>
          <div style={{ marginBottom: '1rem' }}>
            <strong>Customer:</strong> {ticket.customer_name || ticket.customer_email}
          </div>
          <div>
            <strong>Description:</strong> {ticket.description}
          </div>
        </div>
      </div>

      <form onSubmit={handleEscalate} className="card">
        <div className="card-header">
          <h2 className="card-title">Escalation Details</h2>
        </div>
        <div className="card-content">
          <div className="form-group">
            <label className="form-label">Target Tier</label>
            <select 
              className="form-input"
              value={targetTier}
              onChange={(e) => setTargetTier(e.target.value as 'L2' | 'L3')}
            >
              {ESCALATION_TIER_OPTIONS.map(tier => (
                <option key={tier} value={tier}>{tier}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Escalation Reason *</label>
            <textarea 
              className="textarea"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Explain why this ticket needs escalation..."
              required
            />
          </div>

          <div className="form-actions">
            <button 
              type="button" 
              className="btn btn-secondary" 
              onClick={() => navigate('/tickets')}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="btn btn-primary"
              disabled={escalating}
            >
              {escalating ? 'Escalating...' : 'Escalate Ticket'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
import { useState, useEffect } from 'react';
import { get_tickets } from '../api-client';
import type { TicketResponse, TicketListParams } from '../types';

export default function EscalatePage() {
  const [tickets, setTickets] = useState<TicketResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadEscalatedTickets = async () => {
    try {
      setLoading(true);
      const filters: TicketListParams = {
        status: ['waiting_for_info', 'in_progress'],
        priority: ['critical', 'high']
      };
      const data = await get_tickets(filters);
      setTickets(data.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEscalatedTickets();
  }, []);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const getBadgeClass = (type: string, value: string) => {
    return `badge badge-${value.replace('_', '')}`;
  };

  if (loading) return <div className="loading">Loading escalated tickets...</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Escalated Tickets</h1>
        <p className="page-subtitle">High priority and critical tickets requiring attention</p>
      </div>

      {error && <div className="error">{error}</div>}

      {tickets.length === 0 ? (
        <div className="empty-state">
          <h3>No escalated tickets</h3>
          <p>All high priority tickets are being handled within normal parameters.</p>
        </div>
      ) : (
        <div className="card">
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Ticket #</th>
                  <th>Title</th>
                  <th>Status</th>
                  <th>Priority</th>
                  <th>Team</th>
                  <th>SLA Due</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {tickets.map(ticket => (
                  <tr key={ticket.id}>
                    <td>{ticket.ticket_number}</td>
                    <td>{ticket.title}</td>
                    <td>
                      <span className={getBadgeClass('status', ticket.status)}>{ticket.status}</span>
                    </td>
                    <td>
                      {ticket.priority && <span className={getBadgeClass('priority', ticket.priority)}>{ticket.priority}</span>}
                    </td>
                    <td>{ticket.assigned_team_name || 'Unassigned'}</td>
                    <td>{ticket.sla_due_at ? formatDate(ticket.sla_due_at) : 'Not set'}</td>
                    <td>{formatDate(ticket.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
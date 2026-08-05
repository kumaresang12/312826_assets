import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Plus, UserPlus } from 'lucide-react';
import { getTickets } from '../api-client';
import type { Ticket, TicketPriority, TicketStatus } from '../types';

function getPriorityBadgeClass(priority: TicketPriority): string {
  switch (priority) {
    case 'Critical':
      return 'badge-danger';
    case 'High':
      return 'badge-warning';
    case 'Medium':
      return 'badge-info';
    case 'Low':
      return 'badge-gray';
    default:
      return 'badge-gray';
  }
}

function getStatusBadgeClass(status: TicketStatus): string {
  switch (status) {
    case 'Resolved':
      return 'badge-success';
    case 'In Progress':
      return 'badge-info';
    case 'Open':
      return 'badge-warning';
    default:
      return 'badge-gray';
  }
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function TicketsList() {
  const navigate = useNavigate();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [search]);

  async function loadData() {
    setLoading(true);
    try {
      const data = await getTickets(search ? { search } : undefined);
      setTickets(data);
    } catch (error) {
      console.error('Failed to load tickets:', error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h1 className="page-title">Tickets</h1>
            <p className="page-subtitle">Manage service desk tickets and assignments</p>
          </div>
          <Link to="/tickets/new" className="btn btn-primary">
            <Plus size={16} />
            New ticket
          </Link>
        </div>
      </div>

      <div className="card">
        <div className="card-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div className="search-input-wrapper" style={{ width: '300px' }}>
            <Search />
            <input
              type="text"
              className="form-input search-input"
              placeholder="Search tickets…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>Ticket</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Category</th>
                <th>Reporter</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '2rem' }}>
                    <span className="loading-spinner"></span>
                  </td>
                </tr>
              ) : tickets.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-gray-500)' }}>
                    No tickets found
                  </td>
                </tr>
              ) : (
                tickets.map((ticket) => (
                  <tr key={ticket.id}>
                    <td>
                      <div>
                        <div style={{ fontWeight: 500, color: 'var(--color-gray-900)' }}>
                          {ticket.ticket_number}
                        </div>
                        <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-500)' }}>
                          {ticket.title.length > 40 ? ticket.title.slice(0, 40) + '...' : ticket.title}
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${getPriorityBadgeClass(ticket.priority)}`}>
                        {ticket.priority}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${getStatusBadgeClass(ticket.status)}`}>
                        {ticket.status}
                      </span>
                    </td>
                    <td>{ticket.category}</td>
                    <td>{ticket.reporter}</td>
                    <td>{formatDate(ticket.created_at)}</td>
                    <td>
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => navigate(`/tickets/${ticket.id}/assign`)}
                      >
                        <UserPlus size={14} />
                        Assign
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="table-footer">
          <span>Total tickets: <strong>{tickets.length}</strong></span>
        </div>
      </div>
    </div>
  );
}

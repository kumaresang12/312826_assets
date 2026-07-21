import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Plus } from 'lucide-react';
import { getTickets, getTicketSummary } from '../api-client';
import type { TicketBrief, TicketStatus, TicketSummary } from '../types';

const STATUS_TABS: { value: TicketStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
];

export default function RequestsList() {
  const navigate = useNavigate();
  const [tickets, setTickets] = useState<TicketBrief[]>([]);
  const [summary, setSummary] = useState<TicketSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TicketStatus | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadData();
  }, [activeTab, searchQuery]);

  const loadData = async () => {
    try {
      const [ticketsRes, summaryRes] = await Promise.all([
        getTickets({
          status: activeTab === 'all' ? undefined : activeTab,
          search: searchQuery || undefined,
        }),
        getTicketSummary(),
      ]);
      setTickets(ticketsRes.items);
      setSummary(summaryRes);
    } catch (error) {
      console.error('Failed to load tickets:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const month = date.toLocaleString('en-US', { month: 'short' });
    const day = date.getDate();
    const time = date.toLocaleString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
    return `${month} ${day}, ${time}`;
  };

  const getPriorityClass = (priority: string): string => {
    return `badge badge-${priority}`;
  };

  const getStatusClass = (status: string): string => {
    return `badge badge-${status.replace('_', '-')}`;
  };

  const getStatusLabel = (status: string): string => {
    switch (status) {
      case 'open': return 'Open';
      case 'in_progress': return 'In Progress';
      case 'resolved': return 'Resolved';
      case 'closed': return 'Closed';
      default: return status;
    }
  };

  const getPriorityLabel = (priority: string): string => {
    return priority.charAt(0).toUpperCase() + priority.slice(1);
  };

  const getSlaClass = (slaDisplay: string): string => {
    if (slaDisplay.includes('⚠') || slaDisplay.includes('overdue')) return 'danger';
    if (slaDisplay.includes('left') && (slaDisplay.includes('1h') || slaDisplay.includes('2h') || slaDisplay.includes('3h') || slaDisplay.includes('4h'))) return 'warning';
    if (slaDisplay.includes('✓') || slaDisplay.includes('Done')) return 'done';
    if (slaDisplay === 'Closed') return 'normal';
    return 'normal';
  };

  const getPriorityIndicatorClass = (priority: string): string => {
    return `priority-indicator ${priority}`;
  };

  const getAvatarClass = (name: string): string => {
    if (!name) return 'avatar avatar-md avatar-primary';
    const colors = ['avatar-primary', 'avatar-success', 'avatar-pink'];
    const index = name.charCodeAt(0) % colors.length;
    return `avatar avatar-md ${colors[index]}`;
  };

  const handleRowClick = (ticket: TicketBrief) => {
    navigate(`/requests/${ticket.id}/assign`);
  };

  if (loading) {
    return <div className="loading">Loading tickets...</div>;
  }

  return (
    <>
      <header className="page-header">
        <h1 className="page-title">All Requests</h1>
        <div className="header-actions">
          <div className="search-input">
            <Search size={14} color="#9CA3AF" />
            <input
              type="text"
              placeholder="Search tickets…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Link to="/requests/new" className="btn btn-primary btn-lg">
            <Plus size={16} />
            Raise request
          </Link>
        </div>
      </header>

      <div className="tabs-bar">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            className={`tab-item ${activeTab === tab.value ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.value)}
          >
            {tab.label}
          </button>
        ))}
        <div className="filters-right">
          <button className="filter-dropdown">Priority ⌄</button>
          <button className="filter-dropdown">Category ⌄</button>
          <button className="filter-dropdown">Assignee ⌄</button>
        </div>
      </div>

      <div className="table-container">
        <div className="table-header ticket-table-header">
          <span>TICKET ID</span>
          <span>TITLE</span>
          <span>CATEGORY</span>
          <span>PRIORITY</span>
          <span>STATUS</span>
          <span>ASSIGNEE</span>
          <span>CREATED</span>
          <span>SLA</span>
        </div>
        <div className="table-content">
          {tickets.map((ticket) => (
            <div
              key={ticket.id}
              className={`table-row ticket-table-row ${ticket.priority === 'critical' ? 'critical' : ''} ${ticket.status === 'resolved' || ticket.status === 'closed' ? 'ticket-resolved' : ''}`}
              onClick={() => handleRowClick(ticket)}
              style={{ cursor: 'pointer', position: 'relative' }}
            >
              <div className={getPriorityIndicatorClass(ticket.priority)} />
              <span className="ticket-id">{ticket.ticket_number}</span>
              <div>
                <div className="ticket-title">{ticket.title}</div>
                <div className="ticket-subtitle">Reported by: {ticket.reporter_name} · {ticket.reported_ago}</div>
              </div>
              <span className="ticket-category">{ticket.category}</span>
              <span className={getPriorityClass(ticket.priority)}>{getPriorityLabel(ticket.priority)}</span>
              <span className={getStatusClass(ticket.status)}>{getStatusLabel(ticket.status)}</span>
              <div className={`ticket-assignee ${!ticket.assignee_name ? 'unassigned' : ''}`}>
                {ticket.assignee_name ? (
                  <>
                    <span className={getAvatarClass(ticket.assignee_name)}>
                      {ticket.assignee_initials}
                    </span>
                    <span>{ticket.assignee_name}</span>
                  </>
                ) : (
                  <span>Unassigned</span>
                )}
              </div>
              <span className="ticket-created">{formatDate(ticket.created_at)}</span>
              <span className={`ticket-sla ${getSlaClass(ticket.sla_display)}`}>{ticket.sla_display}</span>
            </div>
          ))}
        </div>
      </div>

      {summary && (
        <div className="summary-footer">
          <div className="summary-item">
            <span className="summary-label">Total tickets</span>
            <span className="summary-value">{summary.total}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">Open</span>
            <span className="summary-value primary">{summary.open}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">In Progress</span>
            <span className="summary-value warning">{summary.in_progress}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">Resolved</span>
            <span className="summary-value success">{summary.resolved}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">Critical</span>
            <span className="summary-value error">{summary.critical}</span>
          </div>
          <div className="summary-item">
            <span className="summary-label">SLA breached</span>
            <span className="summary-value error">{summary.sla_breached}</span>
          </div>
        </div>
      )}
    </>
  );
}

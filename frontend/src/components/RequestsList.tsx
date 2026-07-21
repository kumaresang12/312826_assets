import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { getTickets } from '../api-client';
import type { TicketWithDetails, TicketStatus, TicketPriority, TicketCategory } from '../types';

function RequestsList() {
  const navigate = useNavigate();
  const [tickets, setTickets] = useState<TicketWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TicketStatus | 'All'>('All');
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<TicketPriority | ''>('');
  const [categoryFilter, setCategoryFilter] = useState<TicketCategory | ''>('');
  
  const [stats, setStats] = useState({
    total: 0,
    open_count: 0,
    in_progress_count: 0,
    resolved_count: 0,
    critical_count: 0,
    sla_breached_count: 0
  });

  useEffect(() => {
    loadTickets();
  }, [activeTab, search, priorityFilter, categoryFilter]);

  const loadTickets = async () => {
    try {
      setLoading(true);
      const data = await getTickets({
        status: activeTab !== 'All' ? activeTab : undefined,
        priority: priorityFilter || undefined,
        category: categoryFilter || undefined,
        search: search || undefined
      });
      setTickets(data.tickets);
      setStats({
        total: data.total,
        open_count: data.open_count,
        in_progress_count: data.in_progress_count,
        resolved_count: data.resolved_count,
        critical_count: data.critical_count,
        sla_breached_count: data.sla_breached_count
      });
    } catch (error) {
      console.error('Failed to load tickets:', error);
    } finally {
      setLoading(false);
    }
  };

  const tabs: Array<{ value: TicketStatus | 'All'; label: string }> = [
    { value: 'All', label: 'All' },
    { value: 'Open', label: 'Open' },
    { value: 'In Progress', label: 'In Progress' },
    { value: 'Resolved', label: 'Resolved' },
    { value: 'Closed', label: 'Closed' },
  ];

  const getPriorityClass = (priority: TicketPriority) => {
    const classes: Record<TicketPriority, string> = {
      'Critical': 'badge-critical',
      'High': 'badge-high',
      'Medium': 'badge-medium',
      'Low': 'badge-low',
    };
    return classes[priority];
  };

  const getStatusClass = (status: TicketStatus) => {
    const classes: Record<TicketStatus, string> = {
      'Open': 'badge-open',
      'In Progress': 'badge-in-progress',
      'Resolved': 'badge-resolved',
      'Closed': 'badge-closed',
    };
    return classes[status];
  };

  const getRowClass = (priority: TicketPriority, slaStatus: string) => {
    if (slaStatus === 'Breached') return 'table-row-critical';
    const classes: Record<TicketPriority, string> = {
      'Critical': 'table-row-critical',
      'High': 'table-row-high',
      'Medium': 'table-row-medium',
      'Low': 'table-row-low',
    };
    return classes[priority];
  };

  const getSlaClass = (slaStatus: string) => {
    if (slaStatus === 'Breached') return 'sla-indicator breached';
    if (slaStatus === 'At Risk') return 'sla-indicator risk';
    if (slaStatus === 'Done') return 'sla-indicator done';
    return 'sla-indicator ok';
  };

  const getAvatarColor = (name: string) => {
    const colors = ['avatar-1', 'avatar-2', 'avatar-3', 'avatar-4', 'avatar-5'];
    const index = name.charCodeAt(0) % colors.length;
    return colors[index];
  };

  const getInitials = (name: string) => {
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + 
           ', ' + date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
  };

  const handleRowClick = (ticketId: string) => {
    navigate(`/requests/${ticketId}/assign`);
  };

  return (
    <>
      <header className="page-header">
        <div className="page-header-left">
          <h1 className="page-title">All Requests</h1>
        </div>
        <div className="page-header-right">
          <div className="search-box">
            <Search size={14} />
            <input 
              type="text" 
              placeholder="Search tickets…" 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Link to="/requests/new" className="btn btn-primary">
            + Raise request
          </Link>
        </div>
      </header>

      <div className="page-content" style={{ paddingBottom: 0 }}>
        {/* Tabs and Filters */}
        <div className="flex justify-between items-center mb-4" style={{ background: 'var(--color-surface)', padding: 'var(--spacing-2) var(--spacing-4)', marginLeft: '-24px', marginRight: '-24px', marginTop: '-16px' }}>
          <div className="tabs">
            {tabs.map(tab => (
              <button
                key={tab.value}
                className={`tab ${activeTab === tab.value ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.value)}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div className="filters">
            <select 
              className="filter-dropdown"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as TicketPriority | '')}
            >
              <option value="">Priority ▾</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
            <select 
              className="filter-dropdown"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as TicketCategory | '')}
            >
              <option value="">Category ▾</option>
              <option value="Infrastructure">Infrastructure</option>
              <option value="Network">Network</option>
              <option value="Software">Software</option>
              <option value="Hardware">Hardware</option>
              <option value="Onboarding">Onboarding</option>
              <option value="Facilities">Facilities</option>
              <option value="Email / Comms">Email / Comms</option>
            </select>
            <span className="filter-dropdown">Assignee ▾</span>
          </div>
        </div>

        {/* Table */}
        <div className="table-container" style={{ marginLeft: '-24px', marginRight: '-24px' }}>
          <table className="table">
            <thead>
              <tr>
                <th>TICKET ID</th>
                <th>TITLE</th>
                <th>CATEGORY</th>
                <th>PRIORITY</th>
                <th>STATUS</th>
                <th>ASSIGNEE</th>
                <th>CREATED</th>
                <th>SLA</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="text-center text-muted" style={{ padding: '40px' }}>
                    Loading...
                  </td>
                </tr>
              ) : tickets.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center text-muted" style={{ padding: '40px' }}>
                    No tickets found
                  </td>
                </tr>
              ) : (
                tickets.map(ticket => (
                  <tr 
                    key={ticket.id} 
                    className={getRowClass(ticket.priority, ticket.sla_status)}
                    onClick={() => handleRowClick(ticket.id)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td>
                      <span className="link">{ticket.ticket_number}</span>
                    </td>
                    <td>
                      <div>
                        <div style={{ color: ticket.status === 'Closed' || ticket.status === 'Resolved' ? 'var(--color-text-muted)' : 'var(--color-text-primary)' }}>
                          {ticket.title}
                        </div>
                        <div style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-text-light)' }}>
                          Reported by: {ticket.reporter_name} · {ticket.time_ago}
                        </div>
                      </div>
                    </td>
                    <td style={{ color: 'var(--color-text-secondary)' }}>{ticket.category}</td>
                    <td>
                      <span className={`badge ${getPriorityClass(ticket.priority)}`}>
                        {ticket.priority}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${getStatusClass(ticket.status)}`}>
                        {ticket.status}
                      </span>
                    </td>
                    <td>
                      {ticket.assignee_name ? (
                        <div className="flex items-center gap-2">
                          <div className={`avatar avatar-sm ${getAvatarColor(ticket.assignee_name)}`}>
                            {getInitials(ticket.assignee_name)}
                          </div>
                          <span style={{ color: 'var(--color-text-secondary)' }}>{ticket.assignee_name}</span>
                        </div>
                      ) : (
                        <span className="text-light">Unassigned</span>
                      )}
                    </td>
                    <td style={{ color: 'var(--color-text-light)' }}>{formatDate(ticket.created_at)}</td>
                    <td>
                      <span className={getSlaClass(ticket.sla_status)}>
                        {ticket.sla_time_left}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Summary Footer */}
      <div className="summary-footer" style={{ position: 'fixed', bottom: 0, left: 'var(--sidebar-width)', right: 0 }}>
        <div className="summary-item">
          <span className="summary-label">Total tickets</span>
          <span className="summary-value">{stats.total}</span>
        </div>
        <div className="summary-item">
          <span className="summary-label">Open</span>
          <span className="summary-value primary">{stats.open_count}</span>
        </div>
        <div className="summary-item">
          <span className="summary-label">In Progress</span>
          <span className="summary-value" style={{ color: 'var(--color-sla-risk)' }}>{stats.in_progress_count}</span>
        </div>
        <div className="summary-item">
          <span className="summary-label">Resolved</span>
          <span className="summary-value success">{stats.resolved_count}</span>
        </div>
        <div className="summary-item">
          <span className="summary-label">Critical</span>
          <span className="summary-value danger">{stats.critical_count}</span>
        </div>
        <div className="summary-item" style={{ borderRight: 'none' }}>
          <span className="summary-label">SLA breached</span>
          <span className="summary-value danger">{stats.sla_breached_count}</span>
        </div>
      </div>
    </>
  );
}

export default RequestsList;

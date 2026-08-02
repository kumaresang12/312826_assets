import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { getTickets, getCategories, getEmployees } from '../api-client';
import type { TicketWithDetails, Category, EmployeeWithStats, TicketStatus, PriorityLevel } from '../types';

type StatusTab = 'all' | TicketStatus;

export default function RequestsList() {
  const navigate = useNavigate();
  const [tickets, setTickets] = useState<TicketWithDetails[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [employees, setEmployees] = useState<EmployeeWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Filters
  const [activeTab, setActiveTab] = useState<StatusTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<PriorityLevel | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string | 'all'>('all');
  const [assigneeFilter, setAssigneeFilter] = useState<string | 'all'>('all');

  useEffect(() => {
    Promise.all([
      getTickets(),
      getCategories(),
      getEmployees(),
    ]).then(([ticketsData, categoriesData, employeesData]) => {
      setTickets(ticketsData);
      setCategories(categoriesData);
      setEmployees(employeesData);
      setLoading(false);
    }).catch(err => {
      setError(err.message);
      setLoading(false);
    });
  }, []);

  const filteredTickets = useMemo(() => {
    let result = tickets;

    // Status tab filter
    if (activeTab !== 'all') {
      result = result.filter(t => t.status === activeTab);
    }

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(t => 
        t.id.toLowerCase().includes(query) ||
        t.title.toLowerCase().includes(query)
      );
    }

    // Priority filter
    if (priorityFilter !== 'all') {
      result = result.filter(t => t.priority === priorityFilter);
    }

    // Category filter
    if (categoryFilter !== 'all') {
      result = result.filter(t => t.category_id === categoryFilter);
    }

    // Assignee filter
    if (assigneeFilter !== 'all') {
      if (assigneeFilter === 'unassigned') {
        result = result.filter(t => !t.assignee_id);
      } else {
        result = result.filter(t => t.assignee_id === assigneeFilter);
      }
    }

    return result;
  }, [tickets, activeTab, searchQuery, priorityFilter, categoryFilter, assigneeFilter]);

  const stats = useMemo(() => ({
    total: tickets.length,
    open: tickets.filter(t => t.status === 'Open').length,
    inProgress: tickets.filter(t => t.status === 'In Progress').length,
    resolved: tickets.filter(t => t.status === 'Resolved').length,
    critical: tickets.filter(t => t.priority === 'Critical' && t.status !== 'Closed' && t.status !== 'Resolved').length,
    breached: tickets.filter(t => t.sla_status.includes('overdue')).length,
  }), [tickets]);

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const month = date.toLocaleDateString('en-US', { month: 'short' });
    const day = date.getDate();
    const hours = date.getHours().toString().padStart(2, '0');
    const mins = date.getMinutes().toString().padStart(2, '0');
    return `${month} ${day}, ${hours}:${mins}`;
  };

  const getTimeAgo = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);

    if (diffDays > 0) {
      return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    }
    return `${diffHours} hrs ago`;
  };

  const getPriorityClass = (priority: PriorityLevel) => {
    return `badge-${priority.toLowerCase()}`;
  };

  const getStatusClass = (status: TicketStatus) => {
    return `badge-${status.toLowerCase().replace(' ', '-')}`;
  };

  const getRowClass = (ticket: TicketWithDetails) => {
    if (ticket.sla_at_risk || ticket.sla_status.includes('overdue')) {
      return 'table-row-critical';
    }
    switch (ticket.priority) {
      case 'Critical': return 'table-row-critical';
      case 'High': return 'table-row-high';
      case 'Medium': return 'table-row-medium';
      default: return 'table-row-low';
    }
  };

  const getSlaClass = (ticket: TicketWithDetails) => {
    if (ticket.sla_status.includes('overdue') || ticket.sla_status.includes('⚠')) {
      return 'ticket-sla-danger';
    }
    if (ticket.sla_at_risk) {
      return 'ticket-sla-warning';
    }
    if (ticket.sla_status === '✓ Done') {
      return 'ticket-sla-done';
    }
    if (ticket.sla_status === 'Closed') {
      return 'ticket-sla-normal';
    }
    return 'ticket-sla-normal';
  };

  const handleRowClick = (ticketId: string) => {
    navigate(`/requests/${encodeURIComponent(ticketId)}/assign`);
  };

  if (loading) {
    return (
      <>
        <header className="main-header">
          <h1 className="main-header-title">All Requests</h1>
        </header>
        <div className="page-content" style={{ padding: '24px' }}>
          <p>Loading...</p>
        </div>
      </>
    );
  }

  if (error) {
    return (
      <>
        <header className="main-header">
          <h1 className="main-header-title">All Requests</h1>
        </header>
        <div className="page-content" style={{ padding: '24px' }}>
          <p className="text-danger">Error: {error}</p>
        </div>
      </>
    );
  }

  return (
    <>
      <header className="main-header">
        <h1 className="main-header-title">All Requests</h1>
        <div className="main-header-actions">
          <div className="search-input">
            <Search size={14} color="#9CA3AF" />
            <input
              type="text"
              placeholder="Search tickets…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Link to="/raise" className="btn btn-primary">
            + Raise request
          </Link>
        </div>
      </header>

      <div className="requests-page">
        {/* Toolbar with tabs and filters */}
        <div className="requests-toolbar">
          <div className="tabs">
            {(['all', 'Open', 'In Progress', 'Resolved', 'Closed'] as const).map(tab => (
              <button
                key={tab}
                className={`tab ${activeTab === tab ? 'active' : ''}`}
                onClick={() => setActiveTab(tab)}
              >
                {tab === 'all' ? 'All' : tab}
              </button>
            ))}
          </div>

          <div className="requests-filters">
            <select
              className="filter-btn"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as PriorityLevel | 'all')}
            >
              <option value="all">Priority ⌄</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>

            <select
              className="filter-btn"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="all">Category ⌄</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>

            <select
              className="filter-btn"
              value={assigneeFilter}
              onChange={(e) => setAssigneeFilter(e.target.value)}
            >
              <option value="all">Assignee ⌄</option>
              <option value="unassigned">Unassigned</option>
              {employees.map(emp => (
                <option key={emp.id} value={emp.id}>{emp.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="requests-table-wrapper">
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
              {filteredTickets.map(ticket => (
                <tr 
                  key={ticket.id} 
                  className={`${getRowClass(ticket)} cursor-pointer`}
                  onClick={() => handleRowClick(ticket.id)}
                >
                  <td>
                    <span className="ticket-id">{ticket.id}</span>
                  </td>
                  <td className="ticket-title-cell">
                    <div className="ticket-title">{ticket.title}</div>
                    <div className="ticket-meta">
                      Reported by: {ticket.reported_by_name} · {getTimeAgo(ticket.created_at)}
                    </div>
                  </td>
                  <td>{ticket.category_name}</td>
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
                    {ticket.assignee_id ? (
                      <div className="ticket-assignee">
                        <span 
                          className="avatar avatar-md"
                          style={{ backgroundColor: ticket.assignee_avatar_color || '#818CF8' }}
                        >
                          {ticket.assignee_initials}
                        </span>
                        <span className="ticket-assignee-name">{ticket.assignee_name}</span>
                      </div>
                    ) : (
                      <span className="ticket-unassigned">Unassigned</span>
                    )}
                  </td>
                  <td className="text-muted">{formatDate(ticket.created_at)}</td>
                  <td>
                    <span className={`ticket-sla ${getSlaClass(ticket)}`}>
                      {ticket.sla_status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Stats Footer */}
        <div className="stats-footer">
          <div className="stat-item">
            <span className="stat-label">Total tickets</span>
            <span className="stat-value">{stats.total}</span>
          </div>
          <div className="stat-divider" />
          <div className="stat-item">
            <span className="stat-label">Open</span>
            <span className="stat-value" style={{ color: 'var(--color-primary)' }}>{stats.open}</span>
          </div>
          <div className="stat-divider" />
          <div className="stat-item">
            <span className="stat-label">In Progress</span>
            <span className="stat-value" style={{ color: 'var(--color-medium)' }}>{stats.inProgress}</span>
          </div>
          <div className="stat-divider" />
          <div className="stat-item">
            <span className="stat-label">Resolved</span>
            <span className="stat-value" style={{ color: 'var(--color-success)' }}>{stats.resolved}</span>
          </div>
          <div className="stat-divider" />
          <div className="stat-item">
            <span className="stat-label">Critical</span>
            <span className="stat-value" style={{ color: 'var(--color-critical)' }}>{stats.critical}</span>
          </div>
          <div className="stat-divider" />
          <div className="stat-item">
            <span className="stat-label">SLA breached</span>
            <span className="stat-value" style={{ color: 'var(--color-critical)' }}>{stats.breached}</span>
          </div>
        </div>
      </div>
    </>
  );
}

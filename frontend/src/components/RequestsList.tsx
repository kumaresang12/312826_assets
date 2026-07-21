import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getTickets, getCategories, getEmployees } from '../api-client';
import type { TicketWithDetails, Category, EmployeeWithStats, TicketStatus, Priority } from '../types';

function RequestsList() {
  const navigate = useNavigate();
  const [tickets, setTickets] = useState<TicketWithDetails[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [employees, setEmployees] = useState<EmployeeWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [statusFilter, setStatusFilter] = useState<TicketStatus | 'All'>('All');
  const [priorityFilter, setPriorityFilter] = useState<Priority | 'All'>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    Promise.all([
      getTickets(),
      getCategories(),
      getEmployees()
    ]).then(([ticketsData, categoriesData, employeesData]) => {
      setTickets(ticketsData);
      setCategories(categoriesData);
      setEmployees(employeesData);
      setLoading(false);
    }).catch(console.error);
  }, []);

  const filteredTickets = tickets.filter(ticket => {
    if (statusFilter !== 'All' && ticket.status !== statusFilter) return false;
    if (priorityFilter !== 'All' && ticket.priority !== priorityFilter) return false;
    if (categoryFilter !== 'All' && ticket.category_id !== categoryFilter) return false;
    if (assigneeFilter !== 'All') {
      if (assigneeFilter === 'unassigned' && ticket.assignee_id !== null) return false;
      if (assigneeFilter !== 'unassigned' && ticket.assignee_id !== assigneeFilter) return false;
    }
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return ticket.ticket_number.toLowerCase().includes(query) ||
             ticket.title.toLowerCase().includes(query) ||
             ticket.reporter_name.toLowerCase().includes(query);
    }
    return true;
  });

  const statusCounts = {
    all: tickets.length,
    open: tickets.filter(t => t.status === 'Open').length,
    inProgress: tickets.filter(t => t.status === 'In Progress').length,
    resolved: tickets.filter(t => t.status === 'Resolved').length,
    closed: tickets.filter(t => t.status === 'Closed').length,
  };

  const criticalCount = tickets.filter(t => t.priority === 'Critical').length;
  const breachedCount = tickets.filter(t => {
    if (t.status === 'Resolved' || t.status === 'Closed') return false;
    return new Date() > new Date(t.sla_resolution_due);
  }).length;

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const month = date.toLocaleString('en-US', { month: 'short' });
    const day = date.getDate();
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    return `${month} ${day}, ${hours}:${minutes}`;
  };

  const getRelativeTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);
    
    if (diffDays > 0) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    if (diffHours > 0) return `${diffHours} hr${diffHours > 1 ? 's' : ''} ago`;
    return 'Just now';
  };

  const getSLADisplay = (ticket: TicketWithDetails) => {
    if (ticket.status === 'Closed') {
      return { text: 'Closed', className: 'sla-closed' };
    }
    if (ticket.status === 'Resolved') {
      return { text: '✓ Done', className: 'sla-done' };
    }
    
    const now = new Date();
    const due = new Date(ticket.sla_resolution_due);
    const diffMs = due.getTime() - now.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);
    
    if (diffMs < 0) {
      const overHours = Math.abs(diffHours);
      return { text: `⚠ ${overHours}h overdue`, className: 'sla-warning' };
    }
    
    if (diffHours <= 2) {
      return { text: `⚠ ${diffHours}h left`, className: 'sla-warning' };
    }
    
    if (diffHours <= 4) {
      return { text: `${diffHours}h left`, className: 'sla-caution' };
    }
    
    if (diffDays >= 1) {
      return { text: `${diffDays}d left`, className: 'sla-ok' };
    }
    
    return { text: `${diffHours}h left`, className: 'sla-ok' };
  };

  const getPriorityClass = (priority: Priority) => {
    return `badge badge-${priority.toLowerCase()}`;
  };

  const getStatusClass = (status: TicketStatus) => {
    const statusMap: Record<TicketStatus, string> = {
      'Open': 'badge-open',
      'In Progress': 'badge-in-progress',
      'Resolved': 'badge-resolved',
      'Closed': 'badge-closed'
    };
    return `badge ${statusMap[status]}`;
  };

  const getAvatarClass = (code: string | null) => {
    if (!code) return '';
    const codeMap: Record<string, string> = {
      'JD': 'jd',
      'KP': 'kp',
      'SP': 'sp',
      'RT': 'rt',
      'AN': 'an'
    };
    return codeMap[code] || 'jd';
  };

  const getPriorityBarClass = (priority: Priority) => {
    return `priority-bar ${priority.toLowerCase()}`;
  };

  const isCriticalRow = (ticket: TicketWithDetails) => {
    const now = new Date();
    const due = new Date(ticket.sla_resolution_due);
    return ticket.priority === 'Critical' && due.getTime() - now.getTime() < 2 * 60 * 60 * 1000;
  };

  if (loading) {
    return <div className="p-4">Loading...</div>;
  }

  return (
    <>
      <header className="page-header">
        <h1 className="page-title">All Requests</h1>
        <div className="header-actions">
          <div className="search-input">
            <input 
              type="text" 
              placeholder="🔍 Search tickets…"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
          </div>
          <Link to="/requests/new" className="btn btn-primary btn-lg">
            + Raise request
          </Link>
        </div>
      </header>

      <div className="filter-tabs">
        <button 
          className={`filter-tab ${statusFilter === 'All' ? 'active' : ''}`}
          onClick={() => setStatusFilter('All')}
        >
          All
        </button>
        <button 
          className={`filter-tab ${statusFilter === 'Open' ? 'active' : ''}`}
          onClick={() => setStatusFilter('Open')}
        >
          Open
        </button>
        <button 
          className={`filter-tab ${statusFilter === 'In Progress' ? 'active' : ''}`}
          onClick={() => setStatusFilter('In Progress')}
        >
          In Progress
        </button>
        <button 
          className={`filter-tab ${statusFilter === 'Resolved' ? 'active' : ''}`}
          onClick={() => setStatusFilter('Resolved')}
        >
          Resolved
        </button>
        <button 
          className={`filter-tab ${statusFilter === 'Closed' ? 'active' : ''}`}
          onClick={() => setStatusFilter('Closed')}
        >
          Closed
        </button>

        <div className="filter-dropdowns">
          <select 
            className="filter-dropdown"
            value={priorityFilter}
            onChange={e => setPriorityFilter(e.target.value as Priority | 'All')}
          >
            <option value="All">Priority ⌄</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
          <select 
            className="filter-dropdown"
            value={categoryFilter}
            onChange={e => setCategoryFilter(e.target.value)}
          >
            <option value="All">Category ⌄</option>
            {categories.map(cat => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>
          <select 
            className="filter-dropdown"
            value={assigneeFilter}
            onChange={e => setAssigneeFilter(e.target.value)}
          >
            <option value="All">Assignee ⌄</option>
            <option value="unassigned">Unassigned</option>
            {employees.map(emp => (
              <option key={emp.id} value={emp.id}>{emp.full_name}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="table-container">
        <table className="data-table">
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
            {filteredTickets.map(ticket => {
              const sla = getSLADisplay(ticket);
              return (
                <tr 
                  key={ticket.id} 
                  className={isCriticalRow(ticket) ? 'critical-row' : ''}
                  style={{ position: 'relative', cursor: 'pointer' }}
                  onClick={() => navigate(`/requests/${ticket.id}/assign`)}
                >
                  <td>
                    <div style={{ position: 'relative', paddingLeft: '8px' }}>
                      <div 
                        className={getPriorityBarClass(ticket.priority)}
                        style={{ position: 'absolute', left: '-16px', top: '-12px', bottom: '-12px' }}
                      />
                      <span className="ticket-id">{ticket.ticket_number}</span>
                    </div>
                  </td>
                  <td>
                    <div className="ticket-title">{ticket.title}</div>
                    <div className="ticket-meta">
                      Reported by: {ticket.reporter_name} · {getRelativeTime(ticket.created_at)}
                    </div>
                  </td>
                  <td><span className="category-text">{ticket.category_name}</span></td>
                  <td><span className={getPriorityClass(ticket.priority)}>{ticket.priority}</span></td>
                  <td><span className={getStatusClass(ticket.status)}>{ticket.status}</span></td>
                  <td>
                    {ticket.assignee_id ? (
                      <div className="assignee">
                        <div className={`assignee-avatar ${getAvatarClass(ticket.assignee_code)}`}>
                          {ticket.assignee_code}
                        </div>
                        <span className="assignee-name">{ticket.assignee_name}</span>
                      </div>
                    ) : (
                      <span className="unassigned">Unassigned</span>
                    )}
                  </td>
                  <td><span className="created-time">{formatTime(ticket.created_at)}</span></td>
                  <td><span className={`sla-time ${sla.className}`}>{sla.text}</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <footer className="page-footer">
        <div className="stat-item">
          <span className="stat-label">Total tickets</span>
          <span className="stat-value">{statusCounts.all}</span>
        </div>
        <div className="stat-item">
          <span className="stat-label">Open</span>
          <span className="stat-value primary">{statusCounts.open}</span>
        </div>
        <div className="stat-item">
          <span className="stat-label">In Progress</span>
          <span className="stat-value warning">{statusCounts.inProgress}</span>
        </div>
        <div className="stat-item">
          <span className="stat-label">Resolved</span>
          <span className="stat-value success">{statusCounts.resolved}</span>
        </div>
        <div className="stat-item">
          <span className="stat-label">Critical</span>
          <span className="stat-value error">{criticalCount}</span>
        </div>
        <div className="stat-item">
          <span className="stat-label">SLA breached</span>
          <span className="stat-value error">{breachedCount}</span>
        </div>
      </footer>
    </>
  );
}

export default RequestsList;

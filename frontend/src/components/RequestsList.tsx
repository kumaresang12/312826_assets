import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Plus, Clock, CheckCircle, AlertTriangle, ChevronLeft, ChevronRight } from 'lucide-react';
import type { Ticket, Category, Priority, Employee, TicketStatus } from '../types';
import { getTickets, getCategories, getPriorities, getEmployees } from '../api-client';

const STATUS_TABS: { label: string; value: TicketStatus | 'All' }[] = [
  { label: 'All', value: 'All' },
  { label: 'Open', value: 'Open' },
  { label: 'In Progress', value: 'In Progress' },
  { label: 'Resolved', value: 'Resolved' },
  { label: 'Closed', value: 'Closed' },
];

const ITEMS_PER_PAGE = 20;

function getStatusClass(status: TicketStatus): string {
  switch (status) {
    case 'Open': return 'status-open';
    case 'In Progress': return 'status-in-progress';
    case 'Resolved': return 'status-resolved';
    case 'Closed': return 'status-closed';
    default: return '';
  }
}

function getPriorityClass(priority: string): string {
  switch (priority.toLowerCase()) {
    case 'critical': return 'priority-critical';
    case 'high': return 'priority-high';
    case 'medium': return 'priority-medium';
    case 'low': return 'priority-low';
    default: return 'badge-gray';
  }
}

function formatTimeAgo(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffHours / 24);

  if (diffDays > 0) {
    return `${diffDays}d ago`;
  } else if (diffHours > 0) {
    return `${diffHours}h ago`;
  } else {
    const diffMins = Math.floor(diffMs / (1000 * 60));
    return `${diffMins}m ago`;
  }
}

function getSLAStatus(ticket: Ticket): { label: string; class: string; icon: React.ReactNode } {
  if (ticket.status === 'Resolved' || ticket.status === 'Closed') {
    return { label: 'Done', class: 'within', icon: <CheckCircle size={14} /> };
  }

  const now = new Date();
  const deadline = new Date(ticket.sla_override_at || ticket.sla_resolution_at);
  const diffHours = (deadline.getTime() - now.getTime()) / (1000 * 60 * 60);

  if (diffHours < 0) {
    const overdue = Math.abs(Math.floor(diffHours));
    return { label: `${overdue}h overdue`, class: 'breached', icon: <AlertTriangle size={14} /> };
  } else if (diffHours < 2) {
    return { label: `${Math.floor(diffHours * 60)}m left`, class: 'at-risk', icon: <AlertTriangle size={14} /> };
  } else if (diffHours < 24) {
    return { label: `${Math.floor(diffHours)}h left`, class: 'within', icon: <Clock size={14} /> };
  } else {
    const days = Math.floor(diffHours / 24);
    return { label: `${days}d left`, class: 'within', icon: <Clock size={14} /> };
  }
}

export default function RequestsList() {
  const navigate = useNavigate();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [priorities, setPriorities] = useState<Priority[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [activeTab, setActiveTab] = useState<TicketStatus | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPriority, setSelectedPriority] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedAssignee, setSelectedAssignee] = useState('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    async function loadData() {
      try {
        const [ticketsData, categoriesData, prioritiesData, employeesData] = await Promise.all([
          getTickets(),
          getCategories(),
          getPriorities(),
          getEmployees(),
        ]);
        setTickets(ticketsData);
        setCategories(categoriesData);
        setPriorities(prioritiesData);
        setEmployees(employeesData);
      } catch (error) {
        console.error('Failed to load data:', error);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Filter tickets
  const filteredTickets = useMemo(() => {
    let result = tickets;

    if (activeTab !== 'All') {
      result = result.filter(t => t.status === activeTab);
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(t =>
        t.ticket_id.toLowerCase().includes(query) ||
        t.title.toLowerCase().includes(query) ||
        t.reporter_name.toLowerCase().includes(query)
      );
    }

    if (selectedPriority) {
      result = result.filter(t => t.priority_id === selectedPriority);
    }

    if (selectedCategory) {
      result = result.filter(t => t.category_id === selectedCategory);
    }

    if (selectedAssignee) {
      result = result.filter(t => t.assignee_id === selectedAssignee);
    }

    return result;
  }, [tickets, activeTab, searchQuery, selectedPriority, selectedCategory, selectedAssignee]);

  // Pagination
  const totalPages = Math.ceil(filteredTickets.length / ITEMS_PER_PAGE);
  const paginatedTickets = filteredTickets.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, searchQuery, selectedPriority, selectedCategory, selectedAssignee]);

  // Summary stats
  const openCount = tickets.filter(t => t.status === 'Open').length;
  const inProgressCount = tickets.filter(t => t.status === 'In Progress').length;
  const breachedCount = tickets.filter(t => {
    if (t.status === 'Resolved' || t.status === 'Closed') return false;
    const deadline = new Date(t.sla_override_at || t.sla_resolution_at);
    return new Date() > deadline;
  }).length;

  // Tab counts
  const tabCounts: Record<string, number> = {
    'All': tickets.length,
    'Open': openCount,
    'In Progress': inProgressCount,
    'Resolved': tickets.filter(t => t.status === 'Resolved').length,
    'Closed': tickets.filter(t => t.status === 'Closed').length,
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <div className="breadcrumb">
            <Link to="/">Home</Link>
            <span className="breadcrumb-separator">/</span>
            <span>Requests</span>
          </div>
          <h1 className="page-title">Service Requests</h1>
        </div>
        <div className="page-header-right">
          <Link to="/requests/new" className="btn btn-primary">
            <Plus size={18} />
            Raise request
          </Link>
        </div>
      </div>

      <div className="page-content">
        <div className="card">
          {/* Tabs */}
          <div style={{ padding: 'var(--space-4) var(--space-5)', borderBottom: '1px solid var(--color-border-light)' }}>
            <div className="tabs" style={{ marginBottom: 0, borderBottom: 'none' }}>
              {STATUS_TABS.map(tab => (
                <button
                  key={tab.value}
                  className={`tab ${activeTab === tab.value ? 'active' : ''}`}
                  onClick={() => setActiveTab(tab.value)}
                >
                  {tab.label}
                  <span className="tab-count">{tabCounts[tab.value]}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Filters */}
          <div style={{ padding: 'var(--space-4) var(--space-5)', borderBottom: '1px solid var(--color-border-light)' }}>
            <div className="filters-bar">
              <div className="search-box" style={{ flex: 1, maxWidth: '300px' }}>
                <Search className="search-icon" />
                <input
                  type="text"
                  className="form-input"
                  placeholder="Search tickets…"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  style={{ paddingLeft: 'var(--space-10)' }}
                />
              </div>

              <div className="filter-group">
                <select
                  className="form-select"
                  value={selectedPriority}
                  onChange={e => setSelectedPriority(e.target.value)}
                  style={{ width: 'auto', minWidth: '130px' }}
                >
                  <option value="">All Priorities</option>
                  {priorities.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div className="filter-group">
                <select
                  className="form-select"
                  value={selectedCategory}
                  onChange={e => setSelectedCategory(e.target.value)}
                  style={{ width: 'auto', minWidth: '150px' }}
                >
                  <option value="">All Categories</option>
                  {categories.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div className="filter-group">
                <select
                  className="form-select"
                  value={selectedAssignee}
                  onChange={e => setSelectedAssignee(e.target.value)}
                  style={{ width: 'auto', minWidth: '150px' }}
                >
                  <option value="">All Assignees</option>
                  {employees.map(e => (
                    <option key={e.id} value={e.id}>{e.name}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Ticket ID</th>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Assignee</th>
                  <th>Created</th>
                  <th>SLA</th>
                </tr>
              </thead>
              <tbody>
                {paginatedTickets.map(ticket => {
                  const slaStatus = getSLAStatus(ticket);
                  return (
                    <tr
                      key={ticket.id}
                      className="clickable"
                      onClick={() => navigate(`/requests/${ticket.id}`)}
                    >
                      <td>
                        <span style={{ fontFamily: 'monospace', color: 'var(--color-primary-600)' }}>
                          {ticket.ticket_id}
                        </span>
                      </td>
                      <td>
                        <div>
                          <div style={{ fontWeight: 'var(--font-weight-medium)', marginBottom: 'var(--space-1)' }}>
                            {ticket.title}
                          </div>
                          <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)' }}>
                            Reported by: {ticket.reporter_name} · {formatTimeAgo(ticket.created_at)}
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-gray">{ticket.category_name}</span>
                      </td>
                      <td>
                        <span className={`badge ${getPriorityClass(ticket.priority_name)}`}>
                          {ticket.priority_name}
                        </span>
                      </td>
                      <td>
                        <span className={`status-badge ${getStatusClass(ticket.status)}`}>
                          {ticket.status}
                        </span>
                      </td>
                      <td>
                        {ticket.assignee_name || (
                          <span style={{ color: 'var(--color-text-tertiary)' }}>Unassigned</span>
                        )}
                      </td>
                      <td>
                        <span style={{ color: 'var(--color-text-secondary)' }}>
                          {new Date(ticket.created_at).toLocaleDateString()}
                        </span>
                      </td>
                      <td>
                        <div className={`sla-indicator ${slaStatus.class}`}>
                          {slaStatus.icon}
                          {slaStatus.label}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="pagination" style={{ padding: '0 var(--space-5)' }}>
              <div className="pagination-info">
                Showing {((currentPage - 1) * ITEMS_PER_PAGE) + 1} to {Math.min(currentPage * ITEMS_PER_PAGE, filteredTickets.length)} of {filteredTickets.length} tickets
              </div>
              <div className="pagination-controls">
                <button
                  className="pagination-btn"
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft size={16} />
                </button>
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let page: number;
                  if (totalPages <= 5) {
                    page = i + 1;
                  } else if (currentPage <= 3) {
                    page = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    page = totalPages - 4 + i;
                  } else {
                    page = currentPage - 2 + i;
                  }
                  return (
                    <button
                      key={page}
                      className={`pagination-btn ${currentPage === page ? 'active' : ''}`}
                      onClick={() => setCurrentPage(page)}
                    >
                      {page}
                    </button>
                  );
                })}
                <button
                  className="pagination-btn"
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}

          {/* Summary Footer */}
          <div className="summary-footer">
            <div className="summary-item">
              <span className="summary-label">Total tickets:</span>
              <span className="summary-value">{tickets.length}</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Open:</span>
              <span className="summary-value">{openCount}</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">In Progress:</span>
              <span className="summary-value">{inProgressCount}</span>
            </div>
            <div className="summary-item">
              <span className="summary-label" style={{ color: breachedCount > 0 ? 'var(--color-error-600)' : undefined }}>
                SLA breached:
              </span>
              <span className="summary-value" style={{ color: breachedCount > 0 ? 'var(--color-error-600)' : undefined }}>
                {breachedCount}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  Clock,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Plus,
} from 'lucide-react';
import { getTickets, getCategories, getEmployees } from '../api-client';
import type {
  TicketWithDetails,
  Category,
  EmployeeWithStats,
  TicketStatus,
  TicketPriority,
  TicketFilters,
} from '../types';

const STATUS_TABS: { value: TicketStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
];

const PRIORITY_OPTIONS: { value: TicketPriority | ''; label: string }[] = [
  { value: '', label: 'All Priorities' },
  { value: 'critical', label: 'Critical' },
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
];

function formatTimeAgo(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffHours / 24);

  if (diffDays > 0) {
    return `${diffDays}d ago`;
  }
  if (diffHours > 0) {
    return `${diffHours}h ago`;
  }
  const diffMins = Math.floor(diffMs / (1000 * 60));
  return `${diffMins}m ago`;
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function SlaStatusBadge({ ticket }: { ticket: TicketWithDetails }) {
  if (ticket.sla_status === 'done') {
    return (
      <span className="sla-badge sla-done">
        <CheckCircle size={14} />
        Completed
      </span>
    );
  }
  if (ticket.sla_status === 'breached') {
    return (
      <span className="sla-badge sla-breached">
        <XCircle size={14} />
        {ticket.overdue_duration} overdue
      </span>
    );
  }
  if (ticket.sla_status === 'at_risk') {
    return (
      <span className="sla-badge sla-at_risk">
        <AlertTriangle size={14} />
        {ticket.time_remaining} left
      </span>
    );
  }
  return (
    <span className="sla-badge sla-within">
      <Clock size={14} />
      {ticket.time_remaining} left
    </span>
  );
}

export default function RequestsList() {
  const navigate = useNavigate();
  const [tickets, setTickets] = useState<TicketWithDetails[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [employees, setEmployees] = useState<EmployeeWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);

  // Filters
  const [activeTab, setActiveTab] = useState<TicketStatus | 'all'>('all');
  const [search, setSearch] = useState('');
  const [priority, setPriority] = useState<TicketPriority | ''>('');
  const [categoryId, setCategoryId] = useState('');
  const [assigneeId, setAssigneeId] = useState('');

  // Summary counts
  const [summary, setSummary] = useState({
    total: 0,
    open: 0,
    inProgress: 0,
    breached: 0,
  });

  useEffect(() => {
    loadCategories();
    loadEmployees();
  }, []);

  useEffect(() => {
    loadTickets();
  }, [activeTab, search, priority, categoryId, assigneeId, page]);

  async function loadCategories() {
    try {
      const data = await getCategories();
      setCategories(data);
    } catch (err) {
      console.error('Failed to load categories:', err);
    }
  }

  async function loadEmployees() {
    try {
      const data = await getEmployees({ limit: 100 });
      setEmployees(data.items);
    } catch (err) {
      console.error('Failed to load employees:', err);
    }
  }

  async function loadTickets() {
    setLoading(true);
    try {
      const filters: TicketFilters = {
        page,
        limit: 20,
        sort_by: 'created',
        sort_order: 'desc',
      };

      if (activeTab !== 'all') {
        filters.status = activeTab;
      }
      if (search) {
        filters.search = search;
      }
      if (priority) {
        filters.priority = priority;
      }
      if (categoryId) {
        filters.category_id = categoryId;
      }
      if (assigneeId) {
        filters.assignee_id = assigneeId;
      }

      const data = await getTickets(filters);
      setTickets(data.items);
      setTotal(data.total);
      setPages(data.pages);

      // Calculate summary
      const allData = await getTickets({ limit: 1000 });
      const allTickets = allData.items;
      setSummary({
        total: allTickets.length,
        open: allTickets.filter((t) => t.status === 'open').length,
        inProgress: allTickets.filter((t) => t.status === 'in_progress').length,
        breached: allTickets.filter((t) => t.sla_status === 'breached').length,
      });
    } catch (err) {
      console.error('Failed to load tickets:', err);
    } finally {
      setLoading(false);
    }
  }

  function handleTabChange(tab: TicketStatus | 'all') {
    setActiveTab(tab);
    setPage(1);
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
  }

  function handleRowClick(ticketId: string) {
    navigate(`/assign/${ticketId}`);
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="page-title">Service Requests</h1>
            <p className="page-subtitle">
              Manage and track all service desk tickets
            </p>
          </div>
          <Link to="/raise-request" className="btn btn-primary">
            <Plus size={18} />
            New Request
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            className={`tab ${activeTab === tab.value ? 'active' : ''}`}
            onClick={() => handleTabChange(tab.value)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="filter-bar">
        <form onSubmit={handleSearch} className="search-input-wrapper">
          <Search size={18} className="search-input-icon" />
          <input
            type="text"
            className="form-input search-input"
            placeholder="Search tickets..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: 280 }}
          />
        </form>

        <div className="filter-group">
          <Filter size={16} className="text-gray-500" />
          <select
            className="filter-select"
            value={priority}
            onChange={(e) => {
              setPriority(e.target.value as TicketPriority | '');
              setPage(1);
            }}
          >
            {PRIORITY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <select
            className="filter-select"
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <select
            className="filter-select"
            value={assigneeId}
            onChange={(e) => {
              setAssigneeId(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Assignees</option>
            <option value="unassigned">Unassigned</option>
            {employees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.full_name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="card">
        {loading ? (
          <div className="loading-container">
            <div className="loading-spinner" />
          </div>
        ) : tickets.length === 0 ? (
          <div className="empty-state">
            <ListTodo size={64} className="empty-state-icon" />
            <h3 className="empty-state-title">No tickets found</h3>
            <p className="empty-state-description">
              {search || priority || categoryId || assigneeId
                ? 'Try adjusting your filters'
                : 'Create a new request to get started'}
            </p>
          </div>
        ) : (
          <>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Ticket</th>
                    <th>Category</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Assignee</th>
                    <th>Reporter</th>
                    <th>SLA Status</th>
                  </tr>
                </thead>
                <tbody>
                  {tickets.map((ticket) => (
                    <tr
                      key={ticket.id}
                      className="ticket-row"
                      onClick={() => handleRowClick(ticket.id)}
                    >
                      <td>
                        <div className="ticket-id">{ticket.id}</div>
                        <div className="ticket-title">{ticket.title}</div>
                      </td>
                      <td>
                        <span className="badge badge-gray">
                          {ticket.category_name}
                        </span>
                      </td>
                      <td>
                        <span className={`priority-badge priority-${ticket.priority}`}>
                          {ticket.priority}
                        </span>
                      </td>
                      <td>
                        <span className={`status-badge status-${ticket.status}`}>
                          {ticket.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td>
                        {ticket.assignee_name ? (
                          <div className="assignee-cell">
                            <div className="avatar avatar-sm">
                              {getInitials(ticket.assignee_name)}
                            </div>
                            <span>{ticket.assignee_name}</span>
                          </div>
                        ) : (
                          <span className="unassigned">Unassigned</span>
                        )}
                      </td>
                      <td>
                        <div>{ticket.reporter_name}</div>
                        <div className="ticket-meta">
                          {formatTimeAgo(ticket.created_at)}
                        </div>
                      </td>
                      <td>
                        <SlaStatusBadge ticket={ticket} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Summary Footer */}
            <div className="table-summary">
              <div className="table-summary-item">
                <span className="table-summary-label">Total:</span>
                <span className="table-summary-value">{summary.total}</span>
              </div>
              <div className="table-summary-item">
                <span className="table-summary-label">Open:</span>
                <span className="table-summary-value">{summary.open}</span>
              </div>
              <div className="table-summary-item">
                <span className="table-summary-label">In Progress:</span>
                <span className="table-summary-value">{summary.inProgress}</span>
              </div>
              <div className="table-summary-item">
                <span className="table-summary-label" style={{ color: 'var(--color-error-600)' }}>
                  SLA Breached:
                </span>
                <span className="table-summary-value" style={{ color: 'var(--color-error-600)' }}>
                  {summary.breached}
                </span>
              </div>
            </div>

            {/* Pagination */}
            <div className="pagination">
              <div className="pagination-info">
                Showing {(page - 1) * 20 + 1} to {Math.min(page * 20, total)} of{' '}
                {total} results
              </div>
              <div className="pagination-controls">
                <button
                  className="pagination-btn"
                  onClick={() => setPage(page - 1)}
                  disabled={page <= 1}
                >
                  <ChevronLeft size={16} />
                </button>
                <span className="text-sm">
                  Page {page} of {pages}
                </span>
                <button
                  className="pagination-btn"
                  onClick={() => setPage(page + 1)}
                  disabled={page >= pages}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function ListTodo({ size, className }: { size: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect x="3" y="5" width="6" height="6" rx="1" />
      <path d="m3 17 2 2 4-4" />
      <path d="M13 6h8" />
      <path d="M13 12h8" />
      <path d="M13 18h8" />
    </svg>
  );
}

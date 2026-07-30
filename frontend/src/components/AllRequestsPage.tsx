import { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  Clock,
  AlertTriangle,
  AlertCircle,
  CheckCircle,
  XCircle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { getRequests, getCategories, getUsers } from '../api-client';
import type {
  User,
  Request,
  Category,
  RequestStatus,
  RequestPriority,
  SLAStatus,
  PaginatedResponse,
} from '../types';

interface AllRequestsPageProps {
  user: User;
}

type SortField = 'ticket_id' | 'subject' | 'status' | 'priority' | 'created_at' | 'updated_at';
type SortDirection = 'asc' | 'desc';

const STATUS_LABELS: Record<RequestStatus, string> = {
  open: 'Open',
  in_progress: 'In Progress',
  pending: 'Pending',
  resolved: 'Resolved',
  closed: 'Closed',
};

const PRIORITY_LABELS: Record<RequestPriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};

function getStatusIcon(status: RequestStatus) {
  switch (status) {
    case 'open':
      return <Clock size={14} />;
    case 'in_progress':
      return <AlertTriangle size={14} />;
    case 'pending':
      return <AlertCircle size={14} />;
    case 'resolved':
      return <CheckCircle size={14} />;
    case 'closed':
      return <XCircle size={14} />;
  }
}

function getSLAStatusClass(slaStatus: SLAStatus): string {
  switch (slaStatus) {
    case 'on_track':
      return 'sla-on-track';
    case 'at_risk':
      return 'sla-at-risk';
    case 'breached':
      return 'sla-breached';
    default:
      return '';
  }
}

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function AllRequestsPage({ user }: AllRequestsPageProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [requests, setRequests] = useState<PaginatedResponse<Request>>({
    items: [],
    total: 0,
    page: 1,
    page_size: 20,
    total_pages: 0,
  });
  const [categories, setCategories] = useState<Category[]>([]);
  const [agents, setAgents] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters from URL or defaults
  const [statusFilter, setStatusFilter] = useState<RequestStatus | ''>((searchParams.get('status') as RequestStatus) || '');
  const [categoryFilter, setCategoryFilter] = useState(searchParams.get('category') || '');
  const [priorityFilter, setPriorityFilter] = useState<RequestPriority | ''>((searchParams.get('priority') as RequestPriority) || '');
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);
  const [sortField, setSortField] = useState<SortField>('created_at');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  // View tabs for agents/admins
  const [viewTab, setViewTab] = useState<'all' | 'my' | 'unassigned'>('all');

  const isAgentOrAdmin = user.role === 'agent' || user.role === 'admin';

  const fetchRequests = useCallback(async () => {
    setIsLoading(true);
    setError('');

    try {
      const params: Record<string, unknown> = {
        page,
        page_size: 20,
      };

      // Role-based filtering
      if (user.role === 'employee') {
        params.requester_id = user.id;
      } else if (viewTab === 'my') {
        params.assigned_to_id = user.id;
      } else if (viewTab === 'unassigned') {
        params.assigned_to_id = 'unassigned';
      }

      if (statusFilter) params.status = statusFilter;
      if (categoryFilter) params.category_id = categoryFilter;
      if (priorityFilter) params.priority = priorityFilter;
      if (search) params.search = search;

      const data = await getRequests(params as {
        requester_id?: string;
        assigned_to_id?: string;
        category_id?: string;
        status?: RequestStatus;
        priority?: RequestPriority;
        search?: string;
        page?: number;
        page_size?: number;
      });
      setRequests(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load requests');
    } finally {
      setIsLoading(false);
    }
  }, [user, statusFilter, categoryFilter, priorityFilter, search, page, viewTab]);

  useEffect(() => {
    const loadFilters = async () => {
      try {
        const cats = await getCategories('active');
        setCategories(cats);

        if (isAgentOrAdmin) {
          const users = await getUsers({ role: 'agent', status: 'active' });
          setAgents(users);
        }
      } catch (err) {
        console.error('Failed to load filter data:', err);
      }
    };
    loadFilters();
  }, [isAgentOrAdmin]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (statusFilter) params.set('status', statusFilter);
    if (categoryFilter) params.set('category', categoryFilter);
    if (priorityFilter) params.set('priority', priorityFilter);
    if (search) params.set('search', search);
    if (page > 1) params.set('page', String(page));
    setSearchParams(params);
  }, [statusFilter, categoryFilter, priorityFilter, search, page, setSearchParams]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const sortedRequests = [...requests.items].sort((a, b) => {
    let aVal: string | number = '';
    let bVal: string | number = '';

    switch (sortField) {
      case 'ticket_id':
        aVal = a.ticket_id;
        bVal = b.ticket_id;
        break;
      case 'subject':
        aVal = a.subject.toLowerCase();
        bVal = b.subject.toLowerCase();
        break;
      case 'status':
        aVal = a.status;
        bVal = b.status;
        break;
      case 'priority':
        const priorityOrder = { high: 0, medium: 1, low: 2 };
        aVal = priorityOrder[a.priority];
        bVal = priorityOrder[b.priority];
        break;
      case 'created_at':
        aVal = new Date(a.created_at).getTime();
        bVal = new Date(b.created_at).getTime();
        break;
      case 'updated_at':
        aVal = new Date(a.updated_at).getTime();
        bVal = new Date(b.updated_at).getTime();
        break;
    }

    if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
    if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
    return 0;
  });

  const getCategoryName = (categoryId: string): string => {
    const cat = categories.find((c) => c.id === categoryId);
    return cat?.name || 'Unknown';
  };

  const getAgentName = (agentId: string | null): string => {
    if (!agentId) return 'Unassigned';
    const agent = agents.find((a) => a.id === agentId);
    return agent ? `${agent.first_name} ${agent.last_name}` : 'Unknown';
  };

  const SortHeader = ({ field, children }: { field: SortField; children: React.ReactNode }) => (
    <th
      className="sortable"
      onClick={() => handleSort(field)}
      style={{ cursor: 'pointer' }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-1)' }}>
        {children}
        {sortField === field && (
          sortDirection === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />
        )}
      </div>
    </th>
  );

  const clearFilters = () => {
    setStatusFilter('');
    setCategoryFilter('');
    setPriorityFilter('');
    setSearch('');
    setPage(1);
  };

  const hasFilters = statusFilter || categoryFilter || priorityFilter || search;

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {user.role === 'employee' ? 'My Requests' : 'All Requests'}
          </h1>
          <p className="page-subtitle">
            {user.role === 'employee'
              ? 'View and track all your submitted service requests'
              : 'Manage and process service requests'}
          </p>
        </div>
        {user.role === 'employee' && (
          <Link to="/requests/new" className="btn btn-primary">
            New Request
          </Link>
        )}
      </div>

      {/* Tabs for agents/admins */}
      {isAgentOrAdmin && (
        <div className="tabs" style={{ marginBottom: 'var(--spacing-4)' }}>
          <button
            className={`tab ${viewTab === 'all' ? 'active' : ''}`}
            onClick={() => { setViewTab('all'); setPage(1); }}
          >
            All Requests
          </button>
          <button
            className={`tab ${viewTab === 'my' ? 'active' : ''}`}
            onClick={() => { setViewTab('my'); setPage(1); }}
          >
            Assigned to Me
          </button>
          <button
            className={`tab ${viewTab === 'unassigned' ? 'active' : ''}`}
            onClick={() => { setViewTab('unassigned'); setPage(1); }}
          >
            Unassigned
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="card" style={{ marginBottom: 'var(--spacing-4)' }}>
        <div className="card-body">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: 'var(--spacing-4)',
            }}
          >
            <div className="search-container">
              <Search size={16} className="search-icon" />
              <input
                type="text"
                className="search-input"
                placeholder="Search by ticket ID or subject..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            <select
              className="form-select"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as RequestStatus | '');
                setPage(1);
              }}
            >
              <option value="">All Statuses</option>
              {Object.entries(STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>

            <select
              className="form-select"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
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

            <select
              className="form-select"
              value={priorityFilter}
              onChange={(e) => {
                setPriorityFilter(e.target.value as RequestPriority | '');
                setPage(1);
              }}
            >
              <option value="">All Priorities</option>
              {Object.entries(PRIORITY_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>

            {hasFilters && (
              <button
                className="btn btn-secondary"
                onClick={clearFilters}
                style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}
              >
                <Filter size={14} />
                Clear Filters
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Results */}
      {error && (
        <div className="login-error" style={{ marginBottom: 'var(--spacing-4)' }}>
          <AlertCircle size={16} />
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="loading-spinner">
          <div className="spinner" />
        </div>
      ) : sortedRequests.length === 0 ? (
        <div className="card">
          <div className="card-body">
            <div className="empty-state">
              <div className="empty-state-icon">
                <Clock size={32} />
              </div>
              <h3 className="empty-state-title">No requests found</h3>
              <p className="empty-state-description">
                {hasFilters
                  ? 'No requests match your current filters. Try adjusting or clearing them.'
                  : user.role === 'employee'
                  ? "You haven't submitted any requests yet."
                  : 'There are no requests to display.'}
              </p>
              {user.role === 'employee' && !hasFilters && (
                <Link to="/requests/new" className="btn btn-primary">
                  Submit Your First Request
                </Link>
              )}
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="card">
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <SortHeader field="ticket_id">Ticket ID</SortHeader>
                    <SortHeader field="subject">Subject</SortHeader>
                    <th>Category</th>
                    <SortHeader field="status">Status</SortHeader>
                    <SortHeader field="priority">Priority</SortHeader>
                    {isAgentOrAdmin && <th>Assigned To</th>}
                    {isAgentOrAdmin && <th>SLA</th>}
                    <SortHeader field="created_at">Created</SortHeader>
                    <SortHeader field="updated_at">Updated</SortHeader>
                  </tr>
                </thead>
                <tbody>
                  {sortedRequests.map((req) => (
                    <tr key={req.id}>
                      <td>
                        <Link
                          to={`/requests/${req.id}`}
                          className="table-link"
                        >
                          {req.ticket_id}
                        </Link>
                      </td>
                      <td>
                        <Link
                          to={`/requests/${req.id}`}
                          className="table-link"
                          style={{
                            maxWidth: '250px',
                            display: 'block',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {req.subject}
                        </Link>
                      </td>
                      <td>{getCategoryName(req.category_id)}</td>
                      <td>
                        <span className={`badge badge-${req.status}`}>
                          {getStatusIcon(req.status)}
                          {STATUS_LABELS[req.status]}
                        </span>
                      </td>
                      <td>
                        <span className={`badge badge-priority-${req.priority}`}>
                          {PRIORITY_LABELS[req.priority]}
                        </span>
                      </td>
                      {isAgentOrAdmin && (
                        <td>{getAgentName(req.assigned_to_id)}</td>
                      )}
                      {isAgentOrAdmin && (
                        <td>
                          <span className={`sla-indicator ${getSLAStatusClass(req.sla_status)}`}>
                            {req.sla_status === 'on_track' && 'On Track'}
                            {req.sla_status === 'at_risk' && 'At Risk'}
                            {req.sla_status === 'breached' && 'Breached'}
                          </span>
                        </td>
                      )}
                      <td>{formatDate(req.created_at)}</td>
                      <td>{formatDate(req.updated_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination */}
          {requests.total_pages > 1 && (
            <div
              className="pagination"
              style={{
                marginTop: 'var(--spacing-4)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span className="text-muted">
                Showing {(page - 1) * 20 + 1} -{' '}
                {Math.min(page * 20, requests.total)} of {requests.total} requests
              </span>
              <div style={{ display: 'flex', gap: 'var(--spacing-2)' }}>
                <button
                  className="btn btn-secondary"
                  onClick={() => setPage(page - 1)}
                  disabled={page === 1}
                >
                  <ChevronLeft size={16} />
                  Previous
                </button>
                <span
                  style={{
                    padding: 'var(--spacing-2) var(--spacing-4)',
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  Page {page} of {requests.total_pages}
                </span>
                <button
                  className="btn btn-secondary"
                  onClick={() => setPage(page + 1)}
                  disabled={page === requests.total_pages}
                >
                  Next
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

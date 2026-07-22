import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  X,
} from 'lucide-react';
import { getRequests, getCategories, getUsers, bulkOperation } from '../api-client';
import type {
  User,
  ServiceRequest,
  Category,
  RequestStatus,
  Priority,
  RequestFilters,
} from '../types';

interface AllRequestsProps {
  user: User;
}

const STATUS_OPTIONS: { value: RequestStatus; label: string }[] = [
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'pending', label: 'Pending' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
];

const PRIORITY_OPTIONS: { value: Priority; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' },
];

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

type SortField = 'created_at' | 'priority' | 'status' | 'ticket_id';
type SortOrder = 'asc' | 'desc';

export default function AllRequests({ user }: AllRequestsProps) {
  const navigate = useNavigate();
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [agents, setAgents] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<RequestStatus[]>([]);
  const [priorityFilter, setPriorityFilter] = useState<Priority[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('');

  // Filter dropdowns
  const [showStatusFilter, setShowStatusFilter] = useState(false);
  const [showPriorityFilter, setShowPriorityFilter] = useState(false);
  const [showBulkMenu, setShowBulkMenu] = useState(false);

  // Pagination
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [totalRequests, setTotalRequests] = useState(0);

  // Sorting
  const [sortField, setSortField] = useState<SortField>('created_at');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');

  // Selection
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const filters: RequestFilters = {
        page,
        page_size: pageSize,
        search: search || undefined,
        status: statusFilter.length > 0 ? statusFilter : undefined,
        priority: priorityFilter.length > 0 ? priorityFilter : undefined,
        category_id: categoryFilter || undefined,
        assignee_id: assigneeFilter || undefined,
      };

      const data = await getRequests(filters, user.id, user.role);
      
      // Sort locally
      const sorted = [...data].sort((a, b) => {
        let comparison = 0;
        switch (sortField) {
          case 'created_at':
            comparison = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
            break;
          case 'priority': {
            const priorityOrder = { low: 0, medium: 1, high: 2, critical: 3 };
            comparison = priorityOrder[a.priority] - priorityOrder[b.priority];
            break;
          }
          case 'status':
            comparison = a.status.localeCompare(b.status);
            break;
          case 'ticket_id':
            comparison = a.ticket_id.localeCompare(b.ticket_id);
            break;
        }
        return sortOrder === 'asc' ? comparison : -comparison;
      });

      setRequests(sorted);
      setTotalRequests(data.length);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load requests');
    } finally {
      setLoading(false);
    }
  }, [user.id, user.role, page, pageSize, search, statusFilter, priorityFilter, categoryFilter, assigneeFilter, sortField, sortOrder]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [cats, users] = await Promise.all([
          getCategories(),
          getUsers('agent'),
        ]);
        setCategories(cats);
        setAgents(users);
      } catch (err) {
        console.error('Failed to load filter data:', err);
      }
    };
    loadData();
  }, []);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (search.length === 0 || search.length >= 2) {
        setPage(1);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  const handleSelectAll = () => {
    if (selectedIds.size === requests.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(requests.map((r) => r.id)));
    }
  };

  const handleSelectOne = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const handleBulkAction = async (operation: string, value?: string) => {
    if (selectedIds.size === 0) return;

    try {
      await bulkOperation(
        {
          request_ids: Array.from(selectedIds),
          operation: operation as 'status' | 'assign' | 'priority' | 'delete',
          value,
        },
        user.id
      );
      setSelectedIds(new Set());
      setShowBulkMenu(false);
      fetchRequests();
    } catch (err) {
      console.error('Bulk operation failed:', err);
    }
  };

  const toggleStatusFilter = (status: RequestStatus) => {
    setStatusFilter((prev) =>
      prev.includes(status)
        ? prev.filter((s) => s !== status)
        : [...prev, status]
    );
    setPage(1);
  };

  const togglePriorityFilter = (priority: Priority) => {
    setPriorityFilter((prev) =>
      prev.includes(priority)
        ? prev.filter((p) => p !== priority)
        : [...prev, priority]
    );
    setPage(1);
  };

  const clearFilters = () => {
    setSearch('');
    setStatusFilter([]);
    setPriorityFilter([]);
    setCategoryFilter('');
    setAssigneeFilter('');
    setPage(1);
  };

  const totalPages = Math.ceil(totalRequests / pageSize);
  const hasActiveFilters = search || statusFilter.length > 0 || priorityFilter.length > 0 || categoryFilter || assigneeFilter;

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return null;
    return sortOrder === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />;
  };

  return (
    <div>
      {/* Filter Bar */}
      <div className="filter-bar">
        <div className="search-input-wrapper">
          <Search size={16} className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search by title, ID, or description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Status Filter */}
        <div className="filter-dropdown">
          <button
            className={`filter-btn ${statusFilter.length > 0 ? 'active' : ''}`}
            onClick={() => setShowStatusFilter(!showStatusFilter)}
          >
            Status
            {statusFilter.length > 0 && ` (${statusFilter.length})`}
            <ChevronDown size={14} />
          </button>
          {showStatusFilter && (
            <div className="filter-menu">
              {STATUS_OPTIONS.map((opt) => (
                <label key={opt.value} className="filter-option">
                  <input
                    type="checkbox"
                    checked={statusFilter.includes(opt.value)}
                    onChange={() => toggleStatusFilter(opt.value)}
                  />
                  {opt.label}
                </label>
              ))}
            </div>
          )}
        </div>

        {/* Priority Filter */}
        <div className="filter-dropdown">
          <button
            className={`filter-btn ${priorityFilter.length > 0 ? 'active' : ''}`}
            onClick={() => setShowPriorityFilter(!showPriorityFilter)}
          >
            Priority
            {priorityFilter.length > 0 && ` (${priorityFilter.length})`}
            <ChevronDown size={14} />
          </button>
          {showPriorityFilter && (
            <div className="filter-menu">
              {PRIORITY_OPTIONS.map((opt) => (
                <label key={opt.value} className="filter-option">
                  <input
                    type="checkbox"
                    checked={priorityFilter.includes(opt.value)}
                    onChange={() => togglePriorityFilter(opt.value)}
                  />
                  {opt.label}
                </label>
              ))}
            </div>
          )}
        </div>

        {/* Category Filter */}
        <select
          className="form-select"
          style={{ width: 'auto', minWidth: 150 }}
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

        {/* Assignee Filter (Admin only) */}
        {user.role === 'admin' && (
          <select
            className="form-select"
            style={{ width: 'auto', minWidth: 150 }}
            value={assigneeFilter}
            onChange={(e) => {
              setAssigneeFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Assignees</option>
            {agents.map((agent) => (
              <option key={agent.id} value={agent.id}>
                {agent.first_name} {agent.last_name}
              </option>
            ))}
          </select>
        )}

        {hasActiveFilters && (
          <button className="btn btn-ghost btn-sm" onClick={clearFilters}>
            <X size={14} />
            Clear
          </button>
        )}
      </div>

      {/* Bulk Actions */}
      {selectedIds.size > 0 && (
        <div
          className="flex-between mb-4"
          style={{
            padding: 'var(--spacing-3)',
            background: 'var(--color-primary-50)',
            borderRadius: 'var(--radius-lg)',
          }}
        >
          <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 500 }}>
            {selectedIds.size} selected
          </span>
          <div className="flex gap-2">
            <div className="filter-dropdown">
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setShowBulkMenu(!showBulkMenu)}
              >
                <MoreHorizontal size={14} />
                Actions
                <ChevronDown size={14} />
              </button>
              {showBulkMenu && (
                <div className="filter-menu" style={{ right: 0, left: 'auto' }}>
                  <button
                    className="filter-option"
                    style={{ width: '100%', textAlign: 'left', border: 'none', background: 'none', cursor: 'pointer' }}
                    onClick={() => handleBulkAction('status', 'in_progress')}
                  >
                    Mark In Progress
                  </button>
                  <button
                    className="filter-option"
                    style={{ width: '100%', textAlign: 'left', border: 'none', background: 'none', cursor: 'pointer' }}
                    onClick={() => handleBulkAction('status', 'resolved')}
                  >
                    Mark Resolved
                  </button>
                  {user.role === 'admin' && (
                    <>
                      <button
                        className="filter-option"
                        style={{ width: '100%', textAlign: 'left', border: 'none', background: 'none', cursor: 'pointer' }}
                        onClick={() => handleBulkAction('priority', 'high')}
                      >
                        Set High Priority
                      </button>
                      <button
                        className="filter-option"
                        style={{ width: '100%', textAlign: 'left', border: 'none', background: 'none', cursor: 'pointer', color: 'var(--color-error-600)' }}
                        onClick={() => handleBulkAction('delete')}
                      >
                        Delete Selected
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => setSelectedIds(new Set())}
            >
              Clear Selection
            </button>
          </div>
        </div>
      )}

      {/* Requests Table */}
      <div className="card">
        {loading ? (
          <div className="loading-overlay">
            <div className="spinner" />
          </div>
        ) : error ? (
          <div className="empty-state">
            <p className="text-error">{error}</p>
            <button className="btn btn-primary mt-4" onClick={fetchRequests}>
              Retry
            </button>
          </div>
        ) : requests.length === 0 ? (
          <div className="empty-state">
            <p className="empty-state-title">No requests found</p>
            <p className="empty-state-description">
              {hasActiveFilters
                ? 'Try adjusting your filters'
                : 'Create your first request to get started'}
            </p>
            <Link to="/requests/new" className="btn btn-primary">
              Create Request
            </Link>
          </div>
        ) : (
          <>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th className="table-checkbox">
                      <input
                        type="checkbox"
                        checked={selectedIds.size === requests.length && requests.length > 0}
                        onChange={handleSelectAll}
                      />
                    </th>
                    <th
                      className="sortable"
                      onClick={() => handleSort('ticket_id')}
                    >
                      Ticket ID <SortIcon field="ticket_id" />
                    </th>
                    <th>Title</th>
                    <th
                      className="sortable"
                      onClick={() => handleSort('status')}
                    >
                      Status <SortIcon field="status" />
                    </th>
                    <th
                      className="sortable"
                      onClick={() => handleSort('priority')}
                    >
                      Priority <SortIcon field="priority" />
                    </th>
                    <th>Category</th>
                    <th>Requester</th>
                    <th>Assignee</th>
                    <th
                      className="sortable"
                      onClick={() => handleSort('created_at')}
                    >
                      Created <SortIcon field="created_at" />
                    </th>
                    <th>SLA</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.map((request) => (
                    <tr
                      key={request.id}
                      className="clickable"
                      onClick={(e) => {
                        if ((e.target as HTMLElement).closest('input[type="checkbox"]')) return;
                        navigate(`/requests/${request.id}`);
                      }}
                    >
                      <td className="table-checkbox" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={selectedIds.has(request.id)}
                          onChange={() => handleSelectOne(request.id)}
                        />
                      </td>
                      <td style={{ fontWeight: 500 }}>{request.ticket_id}</td>
                      <td className="truncate" style={{ maxWidth: 200 }}>
                        {request.title}
                      </td>
                      <td>
                        <span className={`badge badge-${request.status.replace('_', '-')}`}>
                          {request.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td>
                        <span className={`badge badge-priority-${request.priority}`}>
                          {request.priority}
                        </span>
                      </td>
                      <td>{request.category?.name || '-'}</td>
                      <td>
                        {request.requester
                          ? `${request.requester.first_name} ${request.requester.last_name}`
                          : '-'}
                      </td>
                      <td>
                        {request.assignee
                          ? `${request.assignee.first_name} ${request.assignee.last_name}`
                          : <span className="text-muted">Unassigned</span>}
                      </td>
                      <td className="text-muted">
                        {new Date(request.created_at).toLocaleDateString()}
                      </td>
                      <td>
                        <span className={`badge badge-sla-${request.sla_status.replace('_', '-')}`}>
                          {request.sla_status.replace('_', ' ')}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="pagination">
              <div className="pagination-info">
                Showing {((page - 1) * pageSize) + 1}-{Math.min(page * pageSize, totalRequests)} of {totalRequests} requests
              </div>
              <div className="flex gap-3">
                <select
                  className="form-select"
                  style={{ width: 'auto' }}
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setPage(1);
                  }}
                >
                  {PAGE_SIZE_OPTIONS.map((size) => (
                    <option key={size} value={size}>
                      {size} per page
                    </option>
                  ))}
                </select>
                <div className="pagination-controls">
                  <button
                    className="pagination-btn"
                    disabled={page === 1}
                    onClick={() => setPage(1)}
                  >
                    First
                  </button>
                  <button
                    className="pagination-btn"
                    disabled={page === 1}
                    onClick={() => setPage(page - 1)}
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <span style={{ padding: '0 var(--spacing-2)', fontSize: 'var(--font-size-sm)' }}>
                    Page {page} of {totalPages || 1}
                  </span>
                  <button
                    className="pagination-btn"
                    disabled={page >= totalPages}
                    onClick={() => setPage(page + 1)}
                  >
                    <ChevronRight size={14} />
                  </button>
                  <button
                    className="pagination-btn"
                    disabled={page >= totalPages}
                    onClick={() => setPage(totalPages)}
                  >
                    Last
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

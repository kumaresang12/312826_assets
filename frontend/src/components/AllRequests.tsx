import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Filter,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Eye,
  Edit,
  X,
} from 'lucide-react';
import type { ServiceRequest, RequestStatus, RequestPriority, Category } from '../types';
import { getRequests, getCategories, bulkUpdateRequests, getUsers } from '../api-client';
import type { User } from '../types';

const STATUS_OPTIONS: { value: RequestStatus; label: string }[] = [
  { value: 'new', label: 'New' },
  { value: 'assigned', label: 'Assigned' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'pending', label: 'Pending' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
];

const PRIORITY_OPTIONS: { value: RequestPriority; label: string }[] = [
  { value: 'critical', label: 'Critical' },
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
];

const STATUS_LABELS: Record<string, string> = {
  new: 'New',
  assigned: 'Assigned',
  in_progress: 'In Progress',
  pending: 'Pending',
  resolved: 'Resolved',
  closed: 'Closed',
};

const PER_PAGE_OPTIONS = [10, 25, 50, 100];

export default function AllRequests() {
  const navigate = useNavigate();
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [categories, setCategories] = useState<Category[]>([]);
  const [agents, setAgents] = useState<User[]>([]);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilters, setStatusFilters] = useState<RequestStatus[]>([]);
  const [priorityFilters, setPriorityFilters] = useState<RequestPriority[]>([]);
  const [categoryFilter, setCategoryFilter] = useState('');

  // Pagination
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  // Sorting
  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Selection
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Bulk action state
  const [bulkStatusChange, setBulkStatusChange] = useState<RequestStatus | ''>('');
  const [bulkAssignee, setBulkAssignee] = useState('');

  // Debounced search
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchRequests = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await getRequests({
        status: statusFilters.length > 0 ? statusFilters : undefined,
        priority: priorityFilters.length > 0 ? priorityFilters : undefined,
        category: categoryFilter || undefined,
        search: debouncedSearch || undefined,
        page,
        per_page: perPage,
        sort_by: sortBy,
        sort_order: sortOrder,
      });
      setRequests(data.items);
      setTotal(data.total);
    } catch (error) {
      console.error('Failed to fetch requests:', error);
    } finally {
      setIsLoading(false);
    }
  }, [statusFilters, priorityFilters, categoryFilter, debouncedSearch, page, perPage, sortBy, sortOrder]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  useEffect(() => {
    const fetchMeta = async () => {
      try {
        const [cats, usersData] = await Promise.all([getCategories(), getUsers('agent')]);
        setCategories(cats);
        setAgents(usersData);
      } catch (error) {
        console.error('Failed to fetch metadata:', error);
      }
    };
    fetchMeta();
  }, []);

  const toggleStatusFilter = (status: RequestStatus) => {
    setStatusFilters((prev) =>
      prev.includes(status) ? prev.filter((s) => s !== status) : [...prev, status]
    );
    setPage(1);
  };

  const togglePriorityFilter = (priority: RequestPriority) => {
    setPriorityFilters((prev) =>
      prev.includes(priority) ? prev.filter((p) => p !== priority) : [...prev, priority]
    );
    setPage(1);
  };

  const clearFilters = () => {
    setSearch('');
    setStatusFilters([]);
    setPriorityFilters([]);
    setCategoryFilter('');
    setPage(1);
  };

  const hasActiveFilters = search || statusFilters.length > 0 || priorityFilters.length > 0 || categoryFilter;

  const handleSort = (column: string) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('desc');
    }
    setPage(1);
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === requests.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(requests.map((r) => r.id)));
    }
  };

  const clearSelection = () => {
    setSelectedIds(new Set());
    setBulkStatusChange('');
    setBulkAssignee('');
  };

  const handleBulkStatusChange = async () => {
    if (!bulkStatusChange || selectedIds.size === 0) return;
    try {
      await bulkUpdateRequests(Array.from(selectedIds), { status: bulkStatusChange });
      await fetchRequests();
      clearSelection();
    } catch (error) {
      console.error('Failed to bulk update:', error);
    }
  };

  const handleBulkAssign = async () => {
    if (!bulkAssignee || selectedIds.size === 0) return;
    try {
      await bulkUpdateRequests(Array.from(selectedIds), { assignee_id: bulkAssignee, status: 'assigned' });
      await fetchRequests();
      clearSelection();
    } catch (error) {
      console.error('Failed to bulk assign:', error);
    }
  };

  const totalPages = Math.ceil(total / perPage);
  const startItem = (page - 1) * perPage + 1;
  const endItem = Math.min(page * perPage, total);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const formatRelativeTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return formatDate(dateString);
  };

  const SortIcon = ({ column }: { column: string }) => {
    if (sortBy !== column) return null;
    return sortOrder === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />;
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">All Requests</h1>
        <Link to="/requests/new" className="btn btn-primary">
          New Request
        </Link>
      </div>

      {/* Filters */}
      <div className="filters-bar">
        <div className="search-bar">
          <Search size={18} className="search-bar-icon" />
          <input
            type="text"
            placeholder="Search by ID, title, or submitter..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => setSearch('')}
              style={{ padding: '2px' }}
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="filter-group">
          <Filter size={16} style={{ color: 'var(--color-gray-500)' }} />
          <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-gray-600)' }}>
            Status:
          </span>
          <div className="filter-chips">
            {STATUS_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                className={`filter-chip ${statusFilters.includes(opt.value) ? 'active' : ''}`}
                onClick={() => toggleStatusFilter(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-group">
          <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-gray-600)' }}>
            Priority:
          </span>
          <div className="filter-chips">
            {PRIORITY_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                className={`filter-chip ${priorityFilters.includes(opt.value) ? 'active' : ''}`}
                onClick={() => togglePriorityFilter(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-group">
          <select
            className="form-select"
            style={{ width: 'auto', padding: 'var(--space-1) var(--space-3)' }}
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.name}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        {hasActiveFilters && (
          <button className="btn btn-ghost btn-sm" onClick={clearFilters}>
            Clear All
          </button>
        )}
      </div>

      {/* Bulk Actions */}
      {selectedIds.size > 0 && (
        <div className="bulk-actions-bar">
          <span className="bulk-actions-count">{selectedIds.size} items selected</span>
          
          <select
            className="form-select"
            style={{ width: 'auto', padding: 'var(--space-1) var(--space-3)' }}
            value={bulkStatusChange}
            onChange={(e) => setBulkStatusChange(e.target.value as RequestStatus)}
          >
            <option value="">Change Status...</option>
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          {bulkStatusChange && (
            <button className="btn btn-primary btn-sm" onClick={handleBulkStatusChange}>
              Apply
            </button>
          )}

          <select
            className="form-select"
            style={{ width: 'auto', padding: 'var(--space-1) var(--space-3)' }}
            value={bulkAssignee}
            onChange={(e) => setBulkAssignee(e.target.value)}
          >
            <option value="">Assign To...</option>
            {agents.map((agent) => (
              <option key={agent.id} value={agent.id}>
                {agent.name}
              </option>
            ))}
          </select>
          {bulkAssignee && (
            <button className="btn btn-primary btn-sm" onClick={handleBulkAssign}>
              Assign
            </button>
          )}

          <button className="btn btn-ghost btn-sm" onClick={clearSelection}>
            Clear Selection
          </button>
        </div>
      )}

      {/* Table */}
      <div className="table-container">
        {isLoading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '4rem' }}>
            <div className="spinner" style={{ width: 32, height: 32 }} />
          </div>
        ) : requests.length === 0 ? (
          <div className="empty-state">
            <Search size={64} className="empty-state-icon" />
            <h3 className="empty-state-title">No requests found</h3>
            <p className="empty-state-text">
              Try adjusting your filters or search criteria
            </p>
            {hasActiveFilters && (
              <button className="btn btn-secondary" onClick={clearFilters}>
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th className="table-checkbox">
                  <input
                    type="checkbox"
                    checked={selectedIds.size === requests.length && requests.length > 0}
                    onChange={toggleSelectAll}
                  />
                </th>
                <th className="sortable" onClick={() => handleSort('id')}>
                  ID <SortIcon column="id" />
                </th>
                <th className="sortable" onClick={() => handleSort('title')}>
                  Title <SortIcon column="title" />
                </th>
                <th className="sortable" onClick={() => handleSort('category')}>
                  Category <SortIcon column="category" />
                </th>
                <th className="sortable" onClick={() => handleSort('priority')}>
                  Priority <SortIcon column="priority" />
                </th>
                <th className="sortable" onClick={() => handleSort('status')}>
                  Status <SortIcon column="status" />
                </th>
                <th>Assignee</th>
                <th className="sortable" onClick={() => handleSort('created_at')}>
                  Created <SortIcon column="created_at" />
                </th>
                <th className="sortable" onClick={() => handleSort('updated_at')}>
                  Updated <SortIcon column="updated_at" />
                </th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((request) => (
                <tr key={request.id}>
                  <td className="table-checkbox">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(request.id)}
                      onChange={() => toggleSelect(request.id)}
                    />
                  </td>
                  <td>
                    <Link
                      to={`/requests/${request.id}`}
                      style={{ fontWeight: 500, color: 'var(--color-primary-600)' }}
                    >
                      {request.id}
                    </Link>
                  </td>
                  <td
                    style={{
                      maxWidth: 200,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                    title={request.title}
                  >
                    {request.title}
                  </td>
                  <td>{request.category}</td>
                  <td>
                    <span className={`badge badge-priority-${request.priority}`}>
                      {request.priority}
                    </span>
                  </td>
                  <td>
                    <span className={`badge badge-status-${request.status}`}>
                      {STATUS_LABELS[request.status] || request.status}
                    </span>
                  </td>
                  <td style={{ color: request.assignee ? 'inherit' : 'var(--color-gray-400)' }}>
                    {request.assignee?.name || 'Unassigned'}
                  </td>
                  <td style={{ color: 'var(--color-gray-500)' }}>
                    {formatDate(request.created_at)}
                  </td>
                  <td style={{ color: 'var(--color-gray-500)' }}>
                    {formatRelativeTime(request.updated_at)}
                  </td>
                  <td>
                    <div className="table-actions">
                      <button
                        className="btn btn-ghost btn-sm"
                        title="View"
                        onClick={() => navigate(`/requests/${request.id}`)}
                      >
                        <Eye size={16} />
                      </button>
                      <button
                        className="btn btn-ghost btn-sm"
                        title="Edit"
                        onClick={() => navigate(`/requests/${request.id}`)}
                      >
                        <Edit size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {/* Pagination */}
        {requests.length > 0 && (
          <div className="pagination">
            <div className="pagination-info">
              Showing {startItem}-{endItem} of {total} results
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-gray-600)' }}>
                  Per page:
                </span>
                <select
                  className="form-select"
                  style={{ width: 'auto', padding: 'var(--space-1) var(--space-3)' }}
                  value={perPage}
                  onChange={(e) => {
                    setPerPage(Number(e.target.value));
                    setPage(1);
                  }}
                >
                  {PER_PAGE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pagination-controls">
                <button
                  className="pagination-btn"
                  onClick={() => setPage(1)}
                  disabled={page === 1}
                  title="First page"
                >
                  <ChevronsLeft size={16} />
                </button>
                <button
                  className="pagination-btn"
                  onClick={() => setPage(page - 1)}
                  disabled={page === 1}
                  title="Previous page"
                >
                  <ChevronLeft size={16} />
                </button>

                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum: number;
                  if (totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (page <= 3) {
                    pageNum = i + 1;
                  } else if (page >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = page - 2 + i;
                  }
                  return (
                    <button
                      key={pageNum}
                      className={`pagination-btn ${page === pageNum ? 'active' : ''}`}
                      onClick={() => setPage(pageNum)}
                    >
                      {pageNum}
                    </button>
                  );
                })}

                <button
                  className="pagination-btn"
                  onClick={() => setPage(page + 1)}
                  disabled={page === totalPages}
                  title="Next page"
                >
                  <ChevronRight size={16} />
                </button>
                <button
                  className="pagination-btn"
                  onClick={() => setPage(totalPages)}
                  disabled={page === totalPages}
                  title="Last page"
                >
                  <ChevronsRight size={16} />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

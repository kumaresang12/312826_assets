import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  CheckSquare,
  Square,
  Download,
} from 'lucide-react';
import { getRequests, getCategories, getAgents, bulkUpdateRequests } from '../api-client';
import type {
  RequestListItem,
  Category,
  User,
  RequestStatus,
  RequestPriority,
} from '../types';

interface AllRequestsProps {
  user: User;
}

const statusOptions: { value: RequestStatus | ''; label: string }[] = [
  { value: '', label: 'All Statuses' },
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'pending', label: 'Pending' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
];

const priorityOptions: { value: RequestPriority | ''; label: string }[] = [
  { value: '', label: 'All Priorities' },
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' },
];

const statusLabels: Record<RequestStatus, string> = {
  open: 'Open',
  in_progress: 'In Progress',
  pending: 'Pending',
  resolved: 'Resolved',
  closed: 'Closed',
};

export default function AllRequests({ user }: AllRequestsProps) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [requests, setRequests] = useState<RequestListItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [agents, setAgents] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState<RequestStatus | ''>(
    (searchParams.get('status') as RequestStatus) || ''
  );
  const [priorityFilter, setPriorityFilter] = useState<RequestPriority | ''>(
    (searchParams.get('priority') as RequestPriority) || ''
  );
  const [categoryFilter, setCategoryFilter] = useState(searchParams.get('category_id') || '');
  const [assigneeFilter, setAssigneeFilter] = useState(
    searchParams.get('assignee_id') === 'me' ? user.id : searchParams.get('assignee_id') || ''
  );

  // Selection
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  // Sorting
  const [sortField, setSortField] = useState<keyof RequestListItem>('created_at');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [requestsData, categoriesData, agentsData] = await Promise.all([
          getRequests(),
          getCategories(),
          getAgents(),
        ]);
        setRequests(requestsData);
        setCategories(categoriesData);
        setAgents(agentsData);
      } catch (error) {
        console.error('Failed to fetch data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Apply filters and sorting
  const filteredRequests = useMemo(() => {
    let result = [...requests];

    // Search
    if (search) {
      const searchLower = search.toLowerCase();
      result = result.filter(
        (r) =>
          r.title.toLowerCase().includes(searchLower) ||
          r.ticket_id.toLowerCase().includes(searchLower) ||
          r.requester_name.toLowerCase().includes(searchLower)
      );
    }

    // Status filter
    if (statusFilter) {
      result = result.filter((r) => r.status === statusFilter);
    }

    // Priority filter
    if (priorityFilter) {
      result = result.filter((r) => r.priority === priorityFilter);
    }

    // Category filter
    if (categoryFilter) {
      const cat = categories.find((c) => c.id === categoryFilter);
      if (cat) {
        result = result.filter((r) => r.category_name === cat.name);
      }
    }

    // Assignee filter
    if (assigneeFilter) {
      const agent = agents.find((a) => a.id === assigneeFilter);
      if (agent) {
        result = result.filter((r) => r.assignee_name === agent.name);
      }
    }

    // Sort
    result.sort((a, b) => {
      let aVal = a[sortField];
      let bVal = b[sortField];

      if (aVal === null || aVal === undefined) aVal = '';
      if (bVal === null || bVal === undefined) bVal = '';

      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return sortDir === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      }

      return 0;
    });

    return result;
  }, [
    requests,
    search,
    statusFilter,
    priorityFilter,
    categoryFilter,
    assigneeFilter,
    categories,
    agents,
    sortField,
    sortDir,
  ]);

  // Pagination
  const totalPages = Math.ceil(filteredRequests.length / pageSize);
  const paginatedRequests = filteredRequests.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const handleSort = (field: keyof RequestListItem) => {
    if (sortField === field) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  const handleSelectAll = () => {
    if (selectedIds.size === paginatedRequests.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(paginatedRequests.map((r) => r.id)));
    }
  };

  const handleSelect = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const handleBulkStatusChange = async (newStatus: RequestStatus) => {
    try {
      await bulkUpdateRequests(
        { request_ids: Array.from(selectedIds), status: newStatus },
        user.id
      );
      // Refresh data
      const requestsData = await getRequests();
      setRequests(requestsData);
      setSelectedIds(new Set());
    } catch (error) {
      console.error('Bulk update failed:', error);
    }
  };

  const formatTime = (date: string) => {
    const d = new Date(date);
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('');
    setPriorityFilter('');
    setCategoryFilter('');
    setAssigneeFilter('');
    setSearchParams({});
  };

  if (loading) {
    return (
      <div className="loading-overlay">
        <span className="spinner" style={{ width: 40, height: 40 }} />
      </div>
    );
  }

  return (
    <div>
      {/* Filter Bar */}
      <div className="filter-bar">
        <div className="search-box">
          <Search size={16} className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search by ID, title, or requester..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          className="form-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as RequestStatus | '')}
        >
          {statusOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <select
          className="form-select"
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value as RequestPriority | '')}
        >
          {priorityOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <select
          className="form-select"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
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
          value={assigneeFilter}
          onChange={(e) => setAssigneeFilter(e.target.value)}
        >
          <option value="">All Assignees</option>
          {agents.map((agent) => (
            <option key={agent.id} value={agent.id}>
              {agent.name}
            </option>
          ))}
        </select>

        <button className="btn btn-secondary btn-sm" onClick={clearFilters}>
          Clear
        </button>
      </div>

      {/* Bulk Actions */}
      {selectedIds.size > 0 && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-3)',
            padding: 'var(--space-3) var(--space-4)',
            background: 'var(--color-primary-50)',
            border: '1px solid var(--color-primary-200)',
            borderRadius: 'var(--radius-lg)',
            marginBottom: 'var(--space-4)',
          }}
        >
          <span className="text-sm">
            <strong>{selectedIds.size}</strong> selected
          </span>
          <select
            className="form-select"
            style={{ width: 'auto' }}
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) {
                handleBulkStatusChange(e.target.value as RequestStatus);
                e.target.value = '';
              }
            }}
          >
            <option value="">Change Status...</option>
            {statusOptions
              .filter((opt) => opt.value)
              .map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
          </select>
          <button className="btn btn-secondary btn-sm">
            <Download size={14} />
            Export
          </button>
        </div>
      )}

      {/* Table */}
      <div className="table-container">
        <table className="table">
          <thead>
            <tr>
              <th className="table-checkbox">
                <button
                  className="btn btn-ghost btn-icon btn-sm"
                  onClick={handleSelectAll}
                  style={{ width: 24, height: 24 }}
                >
                  {selectedIds.size === paginatedRequests.length && paginatedRequests.length > 0 ? (
                    <CheckSquare size={16} />
                  ) : (
                    <Square size={16} />
                  )}
                </button>
              </th>
              <th className="sortable" onClick={() => handleSort('ticket_id')}>
                ID {sortField === 'ticket_id' && (sortDir === 'asc' ? '↑' : '↓')}
              </th>
              <th className="sortable" onClick={() => handleSort('title')}>
                Title {sortField === 'title' && (sortDir === 'asc' ? '↑' : '↓')}
              </th>
              <th className="sortable" onClick={() => handleSort('status')}>
                Status {sortField === 'status' && (sortDir === 'asc' ? '↑' : '↓')}
              </th>
              <th className="sortable" onClick={() => handleSort('priority')}>
                Priority {sortField === 'priority' && (sortDir === 'asc' ? '↑' : '↓')}
              </th>
              <th>Category</th>
              <th>Requester</th>
              <th>Assignee</th>
              <th className="sortable" onClick={() => handleSort('created_at')}>
                Created {sortField === 'created_at' && (sortDir === 'asc' ? '↑' : '↓')}
              </th>
            </tr>
          </thead>
          <tbody>
            {paginatedRequests.length === 0 ? (
              <tr>
                <td colSpan={9} style={{ textAlign: 'center', padding: 'var(--space-8)' }}>
                  <div className="text-secondary">No requests found</div>
                </td>
              </tr>
            ) : (
              paginatedRequests.map((request) => (
                <tr
                  key={request.id}
                  onClick={(e) => {
                    if ((e.target as HTMLElement).closest('.table-checkbox')) return;
                    navigate(`/requests/${request.id}`);
                  }}
                  style={{ cursor: 'pointer' }}
                >
                  <td className="table-checkbox" onClick={(e) => e.stopPropagation()}>
                    <button
                      className="btn btn-ghost btn-icon btn-sm"
                      onClick={() => handleSelect(request.id)}
                      style={{ width: 24, height: 24 }}
                    >
                      {selectedIds.has(request.id) ? (
                        <CheckSquare size={16} />
                      ) : (
                        <Square size={16} />
                      )}
                    </button>
                  </td>
                  <td>
                    <span style={{ fontFamily: 'monospace', fontSize: '0.75rem' }}>
                      {request.ticket_id}
                    </span>
                  </td>
                  <td className="truncate" style={{ maxWidth: 200 }}>
                    {request.title}
                  </td>
                  <td>
                    <span className={`status-badge ${request.status}`}>
                      {statusLabels[request.status]}
                    </span>
                  </td>
                  <td>
                    <span className={`priority-badge ${request.priority}`}>
                      {request.priority}
                    </span>
                  </td>
                  <td>{request.category_name}</td>
                  <td>{request.requester_name}</td>
                  <td>{request.assignee_name || '-'}</td>
                  <td>{formatTime(request.created_at)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* Pagination */}
        <div className="pagination">
          <div className="pagination-info">
            Showing {(currentPage - 1) * pageSize + 1} -{' '}
            {Math.min(currentPage * pageSize, filteredRequests.length)} of{' '}
            {filteredRequests.length} requests
          </div>
          <div className="pagination-controls">
            <select
              className="form-select"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              style={{ width: 80 }}
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>

            <button
              className="pagination-btn"
              onClick={() => setCurrentPage(1)}
              disabled={currentPage === 1}
            >
              <ChevronsLeft size={14} />
            </button>
            <button
              className="pagination-btn"
              onClick={() => setCurrentPage(currentPage - 1)}
              disabled={currentPage === 1}
            >
              <ChevronLeft size={14} />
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
              onClick={() => setCurrentPage(currentPage + 1)}
              disabled={currentPage === totalPages}
            >
              <ChevronRight size={14} />
            </button>
            <button
              className="pagination-btn"
              onClick={() => setCurrentPage(totalPages)}
              disabled={currentPage === totalPages}
            >
              <ChevronsRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

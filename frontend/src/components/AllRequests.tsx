import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ChevronUp, ChevronDown, Check, AlertCircle, Clock } from 'lucide-react';
import {
  getRequests,
  getCategories,
  getAgents,
  bulkChangeStatus,
  bulkAssign,
  bulkChangePriority,
} from '../api-client';
import type {
  User,
  ServiceRequest,
  Category,
  RequestFilters,
  RequestStatus,
  RequestPriority,
  SLAStatus,
} from '../types';

interface AllRequestsProps {
  user: User;
}

const STATUSES: RequestStatus[] = ['Open', 'In Progress', 'Pending', 'Resolved', 'Closed', 'Cancelled'];
const PRIORITIES: RequestPriority[] = ['Low', 'Medium', 'High', 'Critical'];

export default function AllRequests({ user }: AllRequestsProps) {
  const navigate = useNavigate();
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [agents, setAgents] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  const [filters, setFilters] = useState<RequestFilters>({
    status: ['Open', 'In Progress', 'Pending'],
    page: 1,
    page_size: 25,
    sort_by: 'created_at',
    sort_order: 'desc',
  });

  const [searchInput, setSearchInput] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showBulkActions, setShowBulkActions] = useState(false);

  const totalPages = Math.ceil(total / (filters.page_size || 25));

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    loadRequests();
  }, [filters]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput !== filters.search) {
        setFilters({ ...filters, search: searchInput || undefined, page: 1 });
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadInitialData = async () => {
    try {
      const [categoriesData, agentsData] = await Promise.all([
        getCategories(),
        getAgents(),
      ]);
      setCategories(categoriesData);
      setAgents(agentsData);
    } catch (error) {
      console.error('Failed to load data:', error);
    }
  };

  const loadRequests = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await getRequests(filters);
      setRequests(response.items);
      setTotal(response.total);
    } catch (error) {
      console.error('Failed to load requests:', error);
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  const handleSort = (column: string) => {
    setFilters({
      ...filters,
      sort_by: column,
      sort_order: filters.sort_by === column && filters.sort_order === 'asc' ? 'desc' : 'asc',
    });
  };

  const handleStatusFilter = (status: RequestStatus) => {
    const currentStatuses = filters.status || [];
    const newStatuses = currentStatuses.includes(status)
      ? currentStatuses.filter((s) => s !== status)
      : [...currentStatuses, status];
    setFilters({ ...filters, status: newStatuses.length > 0 ? newStatuses : undefined, page: 1 });
  };

  const handleSelectAll = () => {
    if (selectedIds.size === requests.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(requests.map((r) => r.id)));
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

  const handleBulkStatus = async (newStatus: RequestStatus) => {
    try {
      await bulkChangeStatus(
        { request_ids: Array.from(selectedIds), new_status: newStatus },
        user.id
      );
      setSelectedIds(new Set());
      setShowBulkActions(false);
      loadRequests();
    } catch (error) {
      console.error('Bulk status change failed:', error);
    }
  };

  const handleBulkAssign = async (assigneeId: string) => {
    try {
      await bulkAssign(
        { request_ids: Array.from(selectedIds), assignee_id: assigneeId },
        user.id
      );
      setSelectedIds(new Set());
      setShowBulkActions(false);
      loadRequests();
    } catch (error) {
      console.error('Bulk assign failed:', error);
    }
  };

  const handleBulkPriority = async (newPriority: RequestPriority) => {
    try {
      await bulkChangePriority(
        { request_ids: Array.from(selectedIds), new_priority: newPriority },
        user.id
      );
      setSelectedIds(new Set());
      setShowBulkActions(false);
      loadRequests();
    } catch (error) {
      console.error('Bulk priority change failed:', error);
    }
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (hours < 1) return 'Just now';
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString();
  };

  const getStatusBadgeClass = (status: RequestStatus) => {
    const statusMap: Record<RequestStatus, string> = {
      'Open': 'badge-status-open',
      'In Progress': 'badge-status-in-progress',
      'Pending': 'badge-status-pending',
      'Resolved': 'badge-status-resolved',
      'Closed': 'badge-status-closed',
      'Cancelled': 'badge-status-cancelled',
    };
    return statusMap[status] || 'badge-status-open';
  };

  const getPriorityBadgeClass = (priority: RequestPriority) => {
    const priorityMap: Record<RequestPriority, string> = {
      'Low': 'badge-priority-low',
      'Medium': 'badge-priority-medium',
      'High': 'badge-priority-high',
      'Critical': 'badge-priority-critical',
    };
    return priorityMap[priority] || 'badge-priority-medium';
  };

  const getSLAIcon = (slaStatus: SLAStatus) => {
    switch (slaStatus) {
      case 'on_track':
        return <Check size={16} color="var(--color-success-600)" />;
      case 'at_risk':
        return <Clock size={16} color="var(--color-warning-600)" />;
      case 'breached':
        return <AlertCircle size={16} color="var(--color-danger-600)" />;
      default:
        return null;
    }
  };

  const SortIcon = ({ column }: { column: string }) => {
    if (filters.sort_by !== column) return null;
    return filters.sort_order === 'asc' ? (
      <ChevronUp size={14} className="sort-icon" />
    ) : (
      <ChevronDown size={14} className="sort-icon" />
    );
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">All Requests</h1>
          <p className="page-subtitle">
            Manage and track all service requests across the organization.
          </p>
        </div>
      </div>

      <div className="card">
        {/* Filters */}
        <div className="filters-bar">
          <div className="search-input-wrapper">
            <Search size={18} />
            <input
              type="text"
              className="search-input"
              placeholder="Search by title, ID, or requester..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>

          <select
            className="filter-select"
            value={filters.category_id || ''}
            onChange={(e) => setFilters({ ...filters, category_id: e.target.value || undefined, page: 1 })}
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            className="filter-select"
            value={filters.assignee_id || ''}
            onChange={(e) => setFilters({ ...filters, assignee_id: e.target.value || undefined, page: 1 })}
          >
            <option value="">All Assignees</option>
            <option value="unassigned">Unassigned</option>
            {agents.map((agent) => (
              <option key={agent.id} value={agent.id}>
                {agent.name}
              </option>
            ))}
          </select>

          <select
            className="filter-select"
            value={filters.priority?.join(',') || ''}
            onChange={(e) => {
              const value = e.target.value;
              setFilters({
                ...filters,
                priority: value ? [value as RequestPriority] : undefined,
                page: 1,
              });
            }}
          >
            <option value="">All Priorities</option>
            {PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {priority}
              </option>
            ))}
          </select>
        </div>

        {/* Status Filter Pills */}
        <div style={{
          display: 'flex',
          gap: 'var(--spacing-2)',
          padding: 'var(--spacing-3) var(--spacing-6)',
          borderBottom: '1px solid var(--color-slate-200)',
          flexWrap: 'wrap',
        }}>
          {STATUSES.map((status) => {
            const isActive = filters.status?.includes(status);
            return (
              <button
                key={status}
                className={`btn btn-sm ${isActive ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => handleStatusFilter(status)}
              >
                {status}
              </button>
            );
          })}
        </div>

        {/* Bulk Actions Bar */}
        {selectedIds.size > 0 && (
          <div className="bulk-actions-bar">
            <span className="bulk-actions-count">
              {selectedIds.size} selected
            </span>
            <div className="bulk-actions-buttons">
              <div className="dropdown" style={{ position: 'relative' }}>
                <button
                  className="btn btn-sm btn-secondary"
                  onClick={() => setShowBulkActions(!showBulkActions)}
                >
                  Change Status
                </button>
                {showBulkActions && (
                  <div className="dropdown-menu" style={{ top: '100%', left: 0, marginTop: '4px' }}>
                    {STATUSES.filter((s) => !['Closed', 'Cancelled'].includes(s)).map((status) => (
                      <button
                        key={status}
                        className="dropdown-item"
                        onClick={() => handleBulkStatus(status)}
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <select
                className="filter-select"
                style={{ height: '36px' }}
                onChange={(e) => {
                  if (e.target.value) {
                    handleBulkAssign(e.target.value);
                    e.target.value = '';
                  }
                }}
              >
                <option value="">Assign To...</option>
                {agents.map((agent) => (
                  <option key={agent.id} value={agent.id}>
                    {agent.name}
                  </option>
                ))}
              </select>
              <select
                className="filter-select"
                style={{ height: '36px' }}
                onChange={(e) => {
                  if (e.target.value) {
                    handleBulkPriority(e.target.value as RequestPriority);
                    e.target.value = '';
                  }
                }}
              >
                <option value="">Set Priority...</option>
                {PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
                  </option>
                ))}
              </select>
              <button
                className="btn btn-sm btn-ghost"
                onClick={() => setSelectedIds(new Set())}
              >
                Clear Selection
              </button>
            </div>
          </div>
        )}

        {/* Table */}
        <div className="table-container">
          {isLoading ? (
            <div className="loading-page">
              <div className="loading-spinner" />
            </div>
          ) : requests.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">
                <Search size={24} />
              </div>
              <p className="empty-state-title">No requests found</p>
              <p className="empty-state-text">
                Try adjusting your filters or search terms to find what you're looking for.
              </p>
            </div>
          ) : (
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
                    className={`sortable ${filters.sort_by === 'ticket_id' ? 'sorted' : ''}`}
                    onClick={() => handleSort('ticket_id')}
                  >
                    ID <SortIcon column="ticket_id" />
                  </th>
                  <th
                    className={`sortable ${filters.sort_by === 'title' ? 'sorted' : ''}`}
                    onClick={() => handleSort('title')}
                  >
                    Title <SortIcon column="title" />
                  </th>
                  <th
                    className={`sortable ${filters.sort_by === 'status' ? 'sorted' : ''}`}
                    onClick={() => handleSort('status')}
                  >
                    Status <SortIcon column="status" />
                  </th>
                  <th
                    className={`sortable ${filters.sort_by === 'priority' ? 'sorted' : ''}`}
                    onClick={() => handleSort('priority')}
                  >
                    Priority <SortIcon column="priority" />
                  </th>
                  <th>Category</th>
                  <th>Requester</th>
                  <th>Assignee</th>
                  <th
                    className={`sortable ${filters.sort_by === 'created_at' ? 'sorted' : ''}`}
                    onClick={() => handleSort('created_at')}
                  >
                    Created <SortIcon column="created_at" />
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
                      if ((e.target as HTMLElement).tagName !== 'INPUT') {
                        navigate(`/requests/${request.id}`);
                      }
                    }}
                  >
                    <td className="table-checkbox" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={selectedIds.has(request.id)}
                        onChange={() => handleSelect(request.id)}
                      />
                    </td>
                    <td>
                      <span style={{
                        fontFamily: 'monospace',
                        fontSize: 'var(--font-size-xs)',
                        color: 'var(--color-slate-500)',
                      }}>
                        {request.ticket_id}
                      </span>
                    </td>
                    <td>
                      <span style={{
                        display: 'block',
                        maxWidth: '250px',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}>
                        {request.title}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${getStatusBadgeClass(request.status)}`}>
                        {request.status}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${getPriorityBadgeClass(request.priority)}`}>
                        {request.priority}
                      </span>
                    </td>
                    <td style={{ color: 'var(--color-slate-600)', fontSize: 'var(--font-size-sm)' }}>
                      {request.category_name}
                    </td>
                    <td>{request.requester_name}</td>
                    <td>{request.assignee_name || <span style={{ color: 'var(--color-slate-400)' }}>Unassigned</span>}</td>
                    <td style={{ color: 'var(--color-slate-500)', fontSize: 'var(--font-size-sm)' }}>
                      {formatTimeAgo(request.created_at)}
                    </td>
                    <td>
                      <span title={request.sla_status.replace('_', ' ').toUpperCase()}>
                        {getSLAIcon(request.sla_status)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        {!isLoading && requests.length > 0 && (
          <div className="pagination">
            <div className="pagination-info">
              Showing {((filters.page || 1) - 1) * (filters.page_size || 25) + 1} to{' '}
              {Math.min((filters.page || 1) * (filters.page_size || 25), total)} of {total} results
            </div>
            <div className="pagination-controls">
              <button
                className="pagination-btn"
                disabled={(filters.page || 1) <= 1}
                onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}
              >
                Prev
              </button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const page = i + 1;
                return (
                  <button
                    key={page}
                    className={`pagination-btn ${filters.page === page ? 'active' : ''}`}
                    onClick={() => setFilters({ ...filters, page })}
                  >
                    {page}
                  </button>
                );
              })}
              <button
                className="pagination-btn"
                disabled={(filters.page || 1) >= totalPages}
                onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

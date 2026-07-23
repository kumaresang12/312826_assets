import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  Filter,
  Plus,
  ChevronLeft,
  ChevronRight,
  X,
  ChevronDown,
} from 'lucide-react';
import type { RequestListItem, RequestFilters, Category, User, RequestStatus, RequestPriority, SLAStatus } from '../types';
import { listRequests, listCategories, listUsers } from '../api-client';

export default function AllRequests() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [requests, setRequests] = useState<RequestListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(25);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);

  const [categories, setCategories] = useState<Category[]>([]);
  const [agents, setAgents] = useState<User[]>([]);

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [filters, setFilters] = useState<RequestFilters>({
    status: searchParams.get('status')?.split(',') as RequestStatus[] | undefined,
    priority: searchParams.get('priority')?.split(',') as RequestPriority[] | undefined,
    category_id: searchParams.get('category_id')?.split(','),
    assigned_to_id: searchParams.get('assigned_to_id')?.split(','),
    sla_status: searchParams.get('sla_status') as SLAStatus | undefined,
  });

  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    Promise.all([
      listCategories(true),
      listUsers('agent'),
    ]).then(([cats, usrs]) => {
      setCategories(cats);
      setAgents(usrs);
    }).catch(console.error);
  }, []);

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    try {
      const activeFilters: RequestFilters = {
        ...filters,
        search: search || undefined,
      };
      const result = await listRequests(activeFilters, page, pageSize, sortBy, sortOrder);
      setRequests(result.items);
      setTotal(result.total);
      setTotalPages(result.total_pages);
    } catch (error) {
      console.error('Failed to fetch requests:', error);
    } finally {
      setLoading(false);
    }
  }, [filters, search, page, pageSize, sortBy, sortOrder]);

  useEffect(() => {
    const debounce = setTimeout(() => {
      fetchRequests();
    }, 300);
    return () => clearTimeout(debounce);
  }, [fetchRequests]);

  const handleSort = (column: string) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('desc');
    }
  };

  const handleFilterChange = (key: keyof RequestFilters, value: string | string[] | undefined) => {
    setFilters((prev: RequestFilters) => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const clearFilters = () => {
    setFilters({});
    setSearch('');
    setSearchParams({});
    setPage(1);
  };

  const hasActiveFilters = Object.values(filters).some(v => v && (Array.isArray(v) ? v.length > 0 : true)) || search;

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatStatusLabel = (status: string) => {
    return status.replace('_', ' ').replace(/\b\w/g, (c: string) => c.toUpperCase());
  };

  const statusOptions: RequestStatus[] = ['open', 'in_progress', 'pending', 'resolved', 'closed'];
  const priorityOptions: RequestPriority[] = ['low', 'medium', 'high', 'critical'];
  const slaStatusOptions: SLAStatus[] = ['on_track', 'at_risk', 'overdue'];

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">All Requests</h1>
          <p className="page-subtitle">
            {total} {total === 1 ? 'request' : 'requests'} total
          </p>
        </div>
        <div className="page-actions">
          <Link to="/requests/new" className="btn btn-primary">
            <Plus size={18} />
            New Request
          </Link>
        </div>
      </div>

      <div className="page-content">
        <div className="card">
          {/* Search and Filter Bar */}
          <div className="filters-bar">
            <div className="search-bar">
              <div className="search-bar-icon">
                <Search />
              </div>
              <input
                type="text"
                placeholder="Search requests..."
                value={search}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            <button
              className={`btn ${showFilters ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setShowFilters(!showFilters)}
            >
              <Filter size={18} />
              Filters
              {hasActiveFilters && (
                <span style={{
                  background: 'var(--color-danger-500)',
                  color: 'white',
                  borderRadius: 'var(--radius-full)',
                  padding: '0 6px',
                  fontSize: 'var(--font-size-xs)',
                  marginLeft: 'var(--spacing-1)',
                }}>
                  •
                </span>
              )}
            </button>

            {hasActiveFilters && (
              <button className="btn btn-ghost btn-sm" onClick={clearFilters}>
                <X size={16} />
                Clear
              </button>
            )}
          </div>

          {/* Expanded Filters */}
          {showFilters && (
            <div style={{
              padding: 'var(--spacing-4) var(--spacing-6)',
              background: 'white',
              borderBottom: '1px solid var(--color-gray-200)',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: 'var(--spacing-4)',
            }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={filters.status?.join(',') || ''}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) => handleFilterChange('status', e.target.value ? e.target.value.split(',') as RequestStatus[] : undefined)}
                >
                  <option value="">All Statuses</option>
                  {statusOptions.map((s: RequestStatus) => (
                    <option key={s} value={s}>{formatStatusLabel(s)}</option>
                  ))}
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Priority</label>
                <select
                  className="form-select"
                  value={filters.priority?.join(',') || ''}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) => handleFilterChange('priority', e.target.value ? e.target.value.split(',') as RequestPriority[] : undefined)}
                >
                  <option value="">All Priorities</option>
                  {priorityOptions.map((p: RequestPriority) => (
                    <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>
                  ))}
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Category</label>
                <select
                  className="form-select"
                  value={filters.category_id?.join(',') || ''}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) => handleFilterChange('category_id', e.target.value ? [e.target.value] : undefined)}
                >
                  <option value="">All Categories</option>
                  {categories.map((c: Category) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Assigned To</label>
                <select
                  className="form-select"
                  value={filters.assigned_to_id?.join(',') || ''}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) => handleFilterChange('assigned_to_id', e.target.value ? [e.target.value] : undefined)}
                >
                  <option value="">All Agents</option>
                  <option value="unassigned">Unassigned</option>
                  {agents.map((a: User) => (
                    <option key={a.id} value={a.id}>{a.first_name} {a.last_name}</option>
                  ))}
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">SLA Status</label>
                <select
                  className="form-select"
                  value={filters.sla_status || ''}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) => handleFilterChange('sla_status', e.target.value || undefined)}
                >
                  <option value="">All SLA Statuses</option>
                  {slaStatusOptions.map((s: SLAStatus) => (
                    <option key={s} value={s}>{formatStatusLabel(s)}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Table */}
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th className="sortable" onClick={() => handleSort('request_number')}>
                    ID
                    {sortBy === 'request_number' && (
                      <span className="sort-icon">
                        <ChevronDown size={14} style={{ transform: sortOrder === 'asc' ? 'rotate(180deg)' : 'none' }} />
                      </span>
                    )}
                  </th>
                  <th className="sortable" onClick={() => handleSort('subject')}>
                    Subject
                    {sortBy === 'subject' && (
                      <span className="sort-icon">
                        <ChevronDown size={14} style={{ transform: sortOrder === 'asc' ? 'rotate(180deg)' : 'none' }} />
                      </span>
                    )}
                  </th>
                  <th>Requester</th>
                  <th>Category</th>
                  <th className="sortable" onClick={() => handleSort('priority')}>
                    Priority
                    {sortBy === 'priority' && (
                      <span className="sort-icon">
                        <ChevronDown size={14} style={{ transform: sortOrder === 'asc' ? 'rotate(180deg)' : 'none' }} />
                      </span>
                    )}
                  </th>
                  <th className="sortable" onClick={() => handleSort('status')}>
                    Status
                    {sortBy === 'status' && (
                      <span className="sort-icon">
                        <ChevronDown size={14} style={{ transform: sortOrder === 'asc' ? 'rotate(180deg)' : 'none' }} />
                      </span>
                    )}
                  </th>
                  <th>Assigned To</th>
                  <th>SLA</th>
                  <th className={`sortable ${sortBy === 'created_at' ? 'sorted' : ''}`} onClick={() => handleSort('created_at')}>
                    Created
                    <span className="sort-icon">
                      <ChevronDown size={14} style={{ transform: sortOrder === 'asc' ? 'rotate(180deg)' : 'none' }} />
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={9} style={{ textAlign: 'center', padding: 'var(--spacing-8)' }}>
                      <div className="loading-state" style={{ padding: 'var(--spacing-4)' }}>
                        <div className="loading-spinner"></div>
                        <p className="loading-text">Loading requests...</p>
                      </div>
                    </td>
                  </tr>
                ) : requests.length === 0 ? (
                  <tr>
                    <td colSpan={9} style={{ textAlign: 'center', padding: 'var(--spacing-8)' }}>
                      <div className="empty-state" style={{ padding: 'var(--spacing-8)' }}>
                        <p className="empty-state-title">No requests found</p>
                        <p className="empty-state-text">
                          {hasActiveFilters
                            ? 'Try adjusting your filters'
                            : 'Create your first request to get started'}
                        </p>
                        {hasActiveFilters ? (
                          <button className="btn btn-secondary" onClick={clearFilters}>
                            Clear Filters
                          </button>
                        ) : (
                          <Link to="/requests/new" className="btn btn-primary">
                            <Plus size={18} />
                            New Request
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  requests.map((request: RequestListItem) => (
                    <tr
                      key={request.id}
                      className="clickable"
                      onClick={() => navigate(`/requests/${request.id}`)}
                    >
                      <td className="primary">{request.request_number}</td>
                      <td className="truncate" style={{ maxWidth: '250px' }}>{request.subject}</td>
                      <td>
                        {request.requester
                          ? `${request.requester.first_name} ${request.requester.last_name}`
                          : '-'}
                      </td>
                      <td>{request.category?.name || '-'}</td>
                      <td>
                        <span className={`badge badge-${request.priority}`}>
                          {request.priority.charAt(0).toUpperCase() + request.priority.slice(1)}
                        </span>
                      </td>
                      <td>
                        <span className={`badge badge-${request.status}`}>
                          {formatStatusLabel(request.status)}
                        </span>
                      </td>
                      <td>
                        {request.assigned_to
                          ? `${request.assigned_to.first_name} ${request.assigned_to.last_name}`
                          : <span style={{ color: 'var(--color-gray-400)' }}>Unassigned</span>}
                      </td>
                      <td>
                        <span className={`badge badge-${request.sla_status}`}>
                          {formatStatusLabel(request.sla_status)}
                        </span>
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>{formatDate(request.created_at)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="pagination">
              <div className="pagination-info">
                Showing {(page - 1) * pageSize + 1} to {Math.min(page * pageSize, total)} of {total} requests
              </div>
              <div className="pagination-controls">
                <button
                  className="pagination-btn"
                  onClick={() => setPage((p: number) => Math.max(1, p - 1))}
                  disabled={page === 1}
                >
                  <ChevronLeft size={18} />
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
                  onClick={() => setPage((p: number) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

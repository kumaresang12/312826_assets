import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../App';
import {
  Search,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  UserPlus,
  RefreshCw,
  Download,
  X
} from 'lucide-react';
import {
  getRequests,
  getUsers,
  getCategories,
  bulkAssignRequests,
  bulkChangeStatus,
  bulkChangePriority
} from '../api-client';
import type {
  ServiceRequest,
  User,
  Category,
  RequestFilters,
  Priority,
  RequestStatus,
  SLAStatus
} from '../types';

type SortField = 'title' | 'status' | 'priority' | 'created_at' | 'assignee';
type SortDirection = 'asc' | 'desc';

interface TabConfig {
  id: string;
  label: string;
  filter: Partial<RequestFilters>;
  roles: string[];
}

const TABS: TabConfig[] = [
  { id: 'all', label: 'All Requests', filter: {}, roles: ['admin'] },
  { id: 'my', label: 'My Requests', filter: {}, roles: ['employee', 'agent', 'admin'] },
  { id: 'assigned', label: 'Assigned to Me', filter: {}, roles: ['agent'] },
  { id: 'unassigned', label: 'Unassigned', filter: { assignee_id: 'none' }, roles: ['agent', 'admin'] },
  { id: 'open', label: 'Open', filter: { status: ['open', 'in-progress'] }, roles: ['employee', 'agent', 'admin'] },
  { id: 'resolved', label: 'Resolved', filter: { status: ['resolved', 'closed'] }, roles: ['employee', 'agent', 'admin'] },
];

const STATUS_OPTIONS: { value: RequestStatus; label: string }[] = [
  { value: 'open', label: 'Open' },
  { value: 'in-progress', label: 'In Progress' },
  { value: 'pending-info', label: 'Pending Info' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
  { value: 'cancelled', label: 'Cancelled' },
];

const PRIORITY_OPTIONS: { value: Priority; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' },
];

const SLA_STATUS_OPTIONS: { value: SLAStatus; label: string }[] = [
  { value: 'on-track', label: 'On Track' },
  { value: 'at-risk', label: 'At Risk' },
  { value: 'breached', label: 'Breached' },
];

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

export default function AllRequests() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Data state
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  // Filter state
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'all');
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState<RequestStatus[]>([]);
  const [priorityFilter, setPriorityFilter] = useState<Priority[]>([]);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');
  const [slaFilter, setSlaFilter] = useState<SLAStatus[]>([]);
  const [page, setPage] = useState(parseInt(searchParams.get('page') || '1'));
  const [pageSize, setPageSize] = useState(parseInt(searchParams.get('pageSize') || '25'));

  // Sort state
  const [sortField, setSortField] = useState<SortField>('created_at');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  // Selection state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Modal state
  const [bulkActionModal, setBulkActionModal] = useState<'assign' | 'status' | 'priority' | null>(null);
  const [bulkActionValue, setBulkActionValue] = useState('');

  // Available tabs based on user role
  const availableTabs = useMemo(() => {
    if (!user) return [];
    return TABS.filter(tab => tab.roles.includes(user.role));
  }, [user]);

  // Load initial data
  useEffect(() => {
    loadUsers();
    loadCategories();
  }, []);

  // Load requests when filters change
  useEffect(() => {
    loadRequests();
  }, [activeTab, search, statusFilter, priorityFilter, categoryFilter, assigneeFilter, slaFilter, page, pageSize, user]);

  // Update URL params
  useEffect(() => {
    const params = new URLSearchParams();
    if (activeTab !== 'all') params.set('tab', activeTab);
    if (search) params.set('search', search);
    if (page > 1) params.set('page', String(page));
    if (pageSize !== 25) params.set('pageSize', String(pageSize));
    setSearchParams(params);
  }, [activeTab, search, page, pageSize, setSearchParams]);

  async function loadUsers() {
    try {
      const data = await getUsers('agent');
      setUsers(data);
    } catch (error) {
      console.error('Failed to load users:', error);
    }
  }

  async function loadCategories() {
    try {
      const data = await getCategories(undefined, true);
      setCategories(data);
    } catch (error) {
      console.error('Failed to load categories:', error);
    }
  }

  async function loadRequests() {
    if (!user) return;
    
    setLoading(true);
    try {
      const tabConfig = TABS.find(t => t.id === activeTab);
      const filters: RequestFilters = {
        ...tabConfig?.filter,
        search: search || undefined,
        status: statusFilter.length > 0 ? statusFilter : tabConfig?.filter.status,
        priority: priorityFilter.length > 0 ? priorityFilter : undefined,
        category_id: categoryFilter || undefined,
        assignee_id: assigneeFilter || tabConfig?.filter.assignee_id,
        sla_status: slaFilter.length > 0 ? slaFilter : undefined,
        page,
        page_size: pageSize,
      };

      // Add role-based filters
      if (activeTab === 'my' || user.role === 'employee') {
        filters.requester_id = user.id;
      }
      if (activeTab === 'assigned' && user.role === 'agent') {
        filters.assignee_id = user.id;
      }

      const data = await getRequests(filters);
      setRequests(data.items);
      setTotalItems(data.total);
      setTotalPages(data.total_pages);
      setSelectedIds(new Set());
    } catch (error) {
      console.error('Failed to load requests:', error);
    } finally {
      setLoading(false);
    }
  }

  // Sort requests locally
  const sortedRequests = useMemo(() => {
    return [...requests].sort((a, b) => {
      let aVal: string | number = '';
      let bVal: string | number = '';

      switch (sortField) {
        case 'title':
          aVal = a.title.toLowerCase();
          bVal = b.title.toLowerCase();
          break;
        case 'status':
          aVal = a.status;
          bVal = b.status;
          break;
        case 'priority':
          const priorityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
          aVal = priorityOrder[a.priority] || 0;
          bVal = priorityOrder[b.priority] || 0;
          break;
        case 'created_at':
          aVal = new Date(a.created_at).getTime();
          bVal = new Date(b.created_at).getTime();
          break;
        case 'assignee':
          aVal = a.assignee ? `${a.assignee.first_name} ${a.assignee.last_name}` : '';
          bVal = b.assignee ? `${b.assignee.first_name} ${b.assignee.last_name}` : '';
          break;
      }

      if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }, [requests, sortField, sortDirection]);

  function handleSort(field: SortField) {
    if (sortField === field) {
      setSortDirection(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  }

  function toggleSelect(id: string) {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  }

  function toggleSelectAll() {
    if (selectedIds.size === sortedRequests.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(sortedRequests.map(r => r.id)));
    }
  }

  async function handleBulkAction() {
    if (!bulkActionValue || selectedIds.size === 0) return;

    try {
      const ids = Array.from(selectedIds);
      
      if (bulkActionModal === 'assign') {
        await bulkAssignRequests({ request_ids: ids, assignee_id: bulkActionValue });
      } else if (bulkActionModal === 'status') {
        await bulkChangeStatus({ request_ids: ids, status: bulkActionValue as RequestStatus });
      } else if (bulkActionModal === 'priority') {
        await bulkChangePriority({ request_ids: ids, priority: bulkActionValue as Priority });
      }

      setBulkActionModal(null);
      setBulkActionValue('');
      setSelectedIds(new Set());
      loadRequests();
    } catch (error) {
      console.error('Bulk action failed:', error);
    }
  }

  function clearFilters() {
    setSearch('');
    setStatusFilter([]);
    setPriorityFilter([]);
    setCategoryFilter('');
    setAssigneeFilter('');
    setSlaFilter([]);
    setPage(1);
  }

  const hasActiveFilters = search || statusFilter.length > 0 || priorityFilter.length > 0 || 
    categoryFilter || assigneeFilter || slaFilter.length > 0;

  function formatDate(dateStr: string) {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (diffDays === 1) {
      return 'Yesterday';
    } else if (diffDays < 7) {
      return `${diffDays} days ago`;
    }
    return date.toLocaleDateString();
  }

  return (
    <>
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h1 className="page-title">Service Requests</h1>
            <p className="page-subtitle">Manage and track all service requests</p>
          </div>
          {(user?.role === 'employee' || user?.role === 'admin') && (
            <Link to="/requests/new" className="btn btn-primary">
              Create Request
            </Link>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs">
        {availableTabs.map(tab => (
          <button
            key={tab.id}
            className={`tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => { setActiveTab(tab.id); setPage(1); }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="request-filters">
        <div className="filter-search">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search requests..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>

        <div className="filter-group">
          <select
            className="filter-select"
            value={statusFilter.join(',')}
            onChange={(e) => setStatusFilter(e.target.value ? e.target.value.split(',') as RequestStatus[] : [])}
          >
            <option value="">All Status</option>
            {STATUS_OPTIONS.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>

          <select
            className="filter-select"
            value={priorityFilter.join(',')}
            onChange={(e) => setPriorityFilter(e.target.value ? e.target.value.split(',') as Priority[] : [])}
          >
            <option value="">All Priority</option>
            {PRIORITY_OPTIONS.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>

          <select
            className="filter-select"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="">All Categories</option>
            {categories.filter(c => !c.parent_id).map(cat => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>

          {(user?.role === 'admin' || user?.role === 'agent') && (
            <select
              className="filter-select"
              value={assigneeFilter}
              onChange={(e) => setAssigneeFilter(e.target.value)}
            >
              <option value="">All Assignees</option>
              <option value="none">Unassigned</option>
              {users.map(u => (
                <option key={u.id} value={u.id}>{u.first_name} {u.last_name}</option>
              ))}
            </select>
          )}

          <select
            className="filter-select"
            value={slaFilter.join(',')}
            onChange={(e) => setSlaFilter(e.target.value ? e.target.value.split(',') as SLAStatus[] : [])}
          >
            <option value="">All SLA</option>
            {SLA_STATUS_OPTIONS.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>

        {hasActiveFilters && (
          <button className="btn btn-ghost btn-sm" onClick={clearFilters}>
            <X size={16} />
            Clear filters
          </button>
        )}
      </div>

      {/* Bulk Actions Bar */}
      {selectedIds.size > 0 && (
        <div className="bulk-actions">
          <span className="bulk-actions-text">{selectedIds.size} selected</span>
          
          {(user?.role === 'admin') && (
            <button className="btn btn-secondary btn-sm" onClick={() => setBulkActionModal('assign')}>
              <UserPlus size={16} />
              Assign
            </button>
          )}
          
          {(user?.role === 'admin' || user?.role === 'agent') && (
            <>
              <button className="btn btn-secondary btn-sm" onClick={() => setBulkActionModal('status')}>
                <RefreshCw size={16} />
                Change Status
              </button>
              <button className="btn btn-secondary btn-sm" onClick={() => setBulkActionModal('priority')}>
                Change Priority
              </button>
            </>
          )}

          {user?.role === 'admin' && (
            <button className="btn btn-secondary btn-sm">
              <Download size={16} />
              Export
            </button>
          )}

          <button className="btn btn-ghost btn-sm" onClick={() => setSelectedIds(new Set())}>
            <X size={16} />
            Clear
          </button>
        </div>
      )}

      {/* Request Table */}
      <div className="card">
        {loading ? (
          <div className="loading-overlay">
            <div className="spinner" />
          </div>
        ) : sortedRequests.length === 0 ? (
          <div className="empty-state">
            <Search size={48} />
            <p className="empty-state-title">No requests found</p>
            <p className="empty-state-description">Try adjusting your filters or create a new request.</p>
          </div>
        ) : (
          <>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th style={{ width: '40px' }}>
                      <input
                        type="checkbox"
                        className="table-checkbox"
                        checked={selectedIds.size === sortedRequests.length && sortedRequests.length > 0}
                        onChange={toggleSelectAll}
                      />
                    </th>
                    <th style={{ width: '100px' }}>ID</th>
                    <th 
                      className="sortable" 
                      onClick={() => handleSort('title')}
                    >
                      Title
                      {sortField === 'title' && (
                        sortDirection === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />
                      )}
                    </th>
                    <th 
                      style={{ width: '120px' }} 
                      className="sortable"
                      onClick={() => handleSort('status')}
                    >
                      Status
                      {sortField === 'status' && (
                        sortDirection === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />
                      )}
                    </th>
                    <th 
                      style={{ width: '100px' }} 
                      className="sortable"
                      onClick={() => handleSort('priority')}
                    >
                      Priority
                      {sortField === 'priority' && (
                        sortDirection === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />
                      )}
                    </th>
                    <th style={{ width: '150px' }}>Category</th>
                    <th 
                      style={{ width: '150px' }} 
                      className="sortable"
                      onClick={() => handleSort('assignee')}
                    >
                      Assignee
                      {sortField === 'assignee' && (
                        sortDirection === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />
                      )}
                    </th>
                    <th 
                      style={{ width: '120px' }} 
                      className="sortable"
                      onClick={() => handleSort('created_at')}
                    >
                      Created
                      {sortField === 'created_at' && (
                        sortDirection === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />
                      )}
                    </th>
                    <th style={{ width: '100px' }}>SLA</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedRequests.map(request => (
                    <tr 
                      key={request.id} 
                      className="request-row"
                      onClick={(e) => {
                        if ((e.target as HTMLElement).tagName !== 'INPUT') {
                          navigate(`/requests/${request.id}`);
                        }
                      }}
                    >
                      <td onClick={e => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          className="table-checkbox"
                          checked={selectedIds.has(request.id)}
                          onChange={() => toggleSelect(request.id)}
                        />
                      </td>
                      <td>
                        <span style={{ fontFamily: 'monospace', fontSize: '12px' }}>
                          {request.id.substring(0, 8)}
                        </span>
                      </td>
                      <td>
                        <span className="request-title">{request.title}</span>
                      </td>
                      <td>
                        <span className={`status-badge ${request.status}`}>
                          {request.status.replace(/-/g, ' ')}
                        </span>
                      </td>
                      <td>
                        <span className={`priority-badge ${request.priority}`}>
                          {request.priority}
                        </span>
                      </td>
                      <td>{request.category?.name || '-'}</td>
                      <td>
                        {request.assignee ? (
                          <span>{request.assignee.first_name} {request.assignee.last_name}</span>
                        ) : (
                          <span style={{ color: 'var(--color-text-tertiary)' }}>Unassigned</span>
                        )}
                      </td>
                      <td>{formatDate(request.created_at)}</td>
                      <td>
                        {request.sla ? (
                          <span className={`sla-badge ${request.sla.resolution_status}`}>
                            {request.sla.resolution_status.replace(/-/g, ' ')}
                          </span>
                        ) : (
                          <span style={{ color: 'var(--color-text-tertiary)' }}>-</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="pagination">
              <div className="pagination-info">
                Showing {((page - 1) * pageSize) + 1} to {Math.min(page * pageSize, totalItems)} of {totalItems} requests
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <select
                  className="filter-select"
                  value={pageSize}
                  onChange={(e) => { setPageSize(parseInt(e.target.value)); setPage(1); }}
                  style={{ width: '80px' }}
                >
                  {PAGE_SIZE_OPTIONS.map(size => (
                    <option key={size} value={size}>{size}</option>
                  ))}
                </select>
                <div className="pagination-controls">
                  <button
                    className="pagination-btn"
                    disabled={page === 1}
                    onClick={() => setPage(p => p - 1)}
                  >
                    <ChevronLeft size={18} />
                  </button>
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNum = i + 1;
                    if (totalPages > 5) {
                      if (page > 3) {
                        pageNum = page - 2 + i;
                      }
                      if (page > totalPages - 2) {
                        pageNum = totalPages - 4 + i;
                      }
                    }
                    if (pageNum < 1 || pageNum > totalPages) return null;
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
                    disabled={page === totalPages}
                    onClick={() => setPage(p => p + 1)}
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Bulk Action Modal */}
      {bulkActionModal && (
        <div className="modal-overlay open" onClick={() => setBulkActionModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {bulkActionModal === 'assign' && 'Assign Requests'}
                {bulkActionModal === 'status' && 'Change Status'}
                {bulkActionModal === 'priority' && 'Change Priority'}
              </h3>
              <button className="modal-close" onClick={() => setBulkActionModal(null)}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: '16px' }}>
                Apply to {selectedIds.size} selected request{selectedIds.size !== 1 ? 's' : ''}
              </p>
              
              {bulkActionModal === 'assign' && (
                <select
                  className="form-select"
                  value={bulkActionValue}
                  onChange={(e) => setBulkActionValue(e.target.value)}
                >
                  <option value="">Select assignee...</option>
                  {users.map(u => (
                    <option key={u.id} value={u.id}>{u.first_name} {u.last_name}</option>
                  ))}
                </select>
              )}

              {bulkActionModal === 'status' && (
                <select
                  className="form-select"
                  value={bulkActionValue}
                  onChange={(e) => setBulkActionValue(e.target.value)}
                >
                  <option value="">Select status...</option>
                  {STATUS_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              )}

              {bulkActionModal === 'priority' && (
                <select
                  className="form-select"
                  value={bulkActionValue}
                  onChange={(e) => setBulkActionValue(e.target.value)}
                >
                  <option value="">Select priority...</option>
                  {PRIORITY_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setBulkActionModal(null)}>
                Cancel
              </button>
              <button 
                className="btn btn-primary" 
                onClick={handleBulkAction}
                disabled={!bulkActionValue}
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

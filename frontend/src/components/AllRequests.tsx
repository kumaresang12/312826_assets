/**
 * All Requests Screen Component
 * Shows all requests with filters, sorting, bulk actions, and pagination
 */

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  CheckCircle,
  AlertCircle,
  XCircle,
  Plus,
  X,
} from 'lucide-react';
import type { 
  ServiceRequestSummary, 
  RequestFilters, 
  RequestStatus, 
  Priority, 
  Category,
  Agent,
  User 
} from '../types';
import { getRequests, getRequestCount, getCategories, getAgents, bulkUpdateStatus, bulkAssign } from '../api-client';

interface AllRequestsProps {
  user: User;
}

const priorityBadgeClass: Record<string, string> = {
  'Low': 'badge-low',
  'Medium': 'badge-medium',
  'High': 'badge-high',
  'Critical': 'badge-critical',
};

const statusBadgeClass: Record<string, string> = {
  'New': 'badge-new',
  'In Progress': 'badge-in-progress',
  'Pending': 'badge-pending',
  'Resolved': 'badge-resolved',
  'Closed': 'badge-closed',
};

const slaBadgeClass: Record<string, string> = {
  'On Track': 'badge-sla-on-track',
  'At Risk': 'badge-sla-at-risk',
  'Breached': 'badge-sla-breached',
};

const slaIcons: Record<string, typeof CheckCircle> = {
  'On Track': CheckCircle,
  'At Risk': AlertCircle,
  'Breached': XCircle,
};

export default function AllRequests({ user }: AllRequestsProps) {
  const [requests, setRequests] = useState<ServiceRequestSummary[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  
  // Filters
  const [filters, setFilters] = useState<RequestFilters>({
    page: 1,
    page_size: 20,
    sort_by: 'created_at',
    sort_order: 'desc',
  });
  const [searchQuery, setSearchQuery] = useState('');

  // Bulk action modal
  const [showBulkModal, setShowBulkModal] = useState<'status' | 'assign' | null>(null);
  const [bulkStatus, setBulkStatus] = useState<RequestStatus>('In Progress');
  const [bulkAssigneeId, setBulkAssigneeId] = useState('');

  useEffect(() => {
    loadCategories();
    loadAgents();
  }, []);

  useEffect(() => {
    loadRequests();
  }, [filters]);

  const loadCategories = async () => {
    try {
      const data = await getCategories();
      setCategories(data);
    } catch (error) {
      console.error('Failed to load categories:', error);
    }
  };

  const loadAgents = async () => {
    try {
      const data = await getAgents();
      setAgents(data);
    } catch (error) {
      console.error('Failed to load agents:', error);
    }
  };

  const loadRequests = async () => {
    setLoading(true);
    try {
      const [requestData, countData] = await Promise.all([
        getRequests(filters),
        getRequestCount(filters),
      ]);
      setRequests(requestData);
      setTotal(countData.total);
    } catch (error) {
      console.error('Failed to load requests:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key: keyof RequestFilters, value: string | number | undefined) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === '' ? undefined : value,
      page: key === 'page' ? value as number : 1,
    }));
    setSelectedIds(new Set());
  };

  const handleSearch = () => {
    handleFilterChange('search', searchQuery);
  };

  const handleSort = (column: string) => {
    setFilters(prev => ({
      ...prev,
      sort_by: column,
      sort_order: prev.sort_by === column && prev.sort_order === 'asc' ? 'desc' : 'asc',
    }));
  };

  const handleClearFilters = () => {
    setFilters({
      page: 1,
      page_size: 20,
      sort_by: 'created_at',
      sort_order: 'desc',
    });
    setSearchQuery('');
    setSelectedIds(new Set());
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === requests.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(requests.map(r => r.id)));
    }
  };

  const handleBulkStatusUpdate = async () => {
    if (selectedIds.size === 0) return;
    
    try {
      await bulkUpdateStatus(
        { request_ids: Array.from(selectedIds), status: bulkStatus },
        user.id
      );
      setShowBulkModal(null);
      setSelectedIds(new Set());
      loadRequests();
    } catch (error) {
      console.error('Failed to update status:', error);
    }
  };

  const handleBulkAssign = async () => {
    if (selectedIds.size === 0 || !bulkAssigneeId) return;
    
    try {
      await bulkAssign(
        { request_ids: Array.from(selectedIds), assignee_id: bulkAssigneeId },
        user.id
      );
      setShowBulkModal(null);
      setSelectedIds(new Set());
      setBulkAssigneeId('');
      loadRequests();
    } catch (error) {
      console.error('Failed to assign:', error);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const totalPages = Math.ceil(total / (filters.page_size || 20));
  const startItem = ((filters.page || 1) - 1) * (filters.page_size || 20) + 1;
  const endItem = Math.min((filters.page || 1) * (filters.page_size || 20), total);

  const SortIcon = ({ column }: { column: string }) => {
    if (filters.sort_by !== column) return null;
    return filters.sort_order === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />;
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">All Requests</h1>
          <p className="page-subtitle">Manage and track all service requests</p>
        </div>
        <div className="page-actions">
          <Link to="/requests/new" className="btn btn-primary">
            <Plus size={18} />
            New Request
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="filter-bar">
        <div className="search-input-wrapper">
          <Search size={18} style={{ color: 'var(--color-text-muted)' }} />
          <input
            type="text"
            placeholder="Search by ID, title, or requester..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          />
          {searchQuery && (
            <button 
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-muted)' }}
              onClick={() => { setSearchQuery(''); handleFilterChange('search', undefined); }}
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="filter-group">
          <label className="filter-label">Status:</label>
          <select
            className="filter-select"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value as RequestStatus)}
          >
            <option value="">All</option>
            <option value="New">New</option>
            <option value="In Progress">In Progress</option>
            <option value="Pending">Pending</option>
            <option value="Resolved">Resolved</option>
            <option value="Closed">Closed</option>
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Priority:</label>
          <select
            className="filter-select"
            value={filters.priority || ''}
            onChange={(e) => handleFilterChange('priority', e.target.value as Priority)}
          >
            <option value="">All</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Category:</label>
          <select
            className="filter-select"
            value={filters.category || ''}
            onChange={(e) => handleFilterChange('category', e.target.value)}
          >
            <option value="">All</option>
            {categories.map(cat => (
              <option key={cat.id} value={cat.name}>{cat.name}</option>
            ))}
          </select>
        </div>

        <button className="btn btn-sm btn-outline" onClick={handleClearFilters}>
          Clear Filters
        </button>
      </div>

      {/* Bulk Actions */}
      {selectedIds.size > 0 && (
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: 'var(--space-4)', 
          padding: 'var(--space-3) var(--space-4)',
          background: 'var(--color-primary-50)',
          borderRadius: 'var(--radius-lg)',
          marginBottom: 'var(--space-4)',
        }}>
          <span style={{ fontWeight: 500 }}>{selectedIds.size} selected</span>
          <button className="btn btn-sm btn-secondary" onClick={() => setShowBulkModal('status')}>
            Update Status
          </button>
          <button className="btn btn-sm btn-secondary" onClick={() => setShowBulkModal('assign')}>
            Assign To
          </button>
          <button className="btn btn-sm btn-outline" onClick={() => setSelectedIds(new Set())}>
            Clear Selection
          </button>
        </div>
      )}

      {/* Table */}
      <div className="card">
        <div className="table-container">
          {loading ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'var(--space-12)' }}>
              <div className="loading-spinner" style={{ width: '40px', height: '40px' }} />
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: '40px' }}>
                    <input
                      type="checkbox"
                      checked={requests.length > 0 && selectedIds.size === requests.length}
                      onChange={toggleSelectAll}
                      className="checkbox-input"
                    />
                  </th>
                  <th className="sortable" onClick={() => handleSort('id')}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
                      Ticket ID <SortIcon column="id" />
                    </span>
                  </th>
                  <th className="sortable" onClick={() => handleSort('title')}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
                      Title <SortIcon column="title" />
                    </span>
                  </th>
                  <th>Requester</th>
                  <th>Category</th>
                  <th className="sortable" onClick={() => handleSort('priority')}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
                      Priority <SortIcon column="priority" />
                    </span>
                  </th>
                  <th className="sortable" onClick={() => handleSort('status')}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
                      Status <SortIcon column="status" />
                    </span>
                  </th>
                  <th>Assignee</th>
                  <th className="sortable" onClick={() => handleSort('created_at')}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
                      Created <SortIcon column="created_at" />
                    </span>
                  </th>
                  <th>SLA</th>
                </tr>
              </thead>
              <tbody>
                {requests.map(request => {
                  const SLAIcon = slaIcons[request.sla_status];
                  return (
                    <tr key={request.id}>
                      <td>
                        <input
                          type="checkbox"
                          checked={selectedIds.has(request.id)}
                          onChange={() => toggleSelect(request.id)}
                          className="checkbox-input"
                        />
                      </td>
                      <td>
                        <Link to={`/requests/${request.id}`} className="table-link">
                          {request.id}
                        </Link>
                      </td>
                      <td style={{ maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        <Link to={`/requests/${request.id}`} style={{ color: 'inherit' }}>
                          {request.title}
                        </Link>
                      </td>
                      <td>{request.requester_name}</td>
                      <td>{request.category}</td>
                      <td>
                        <span className={`badge ${priorityBadgeClass[request.priority]}`}>
                          {request.priority}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${statusBadgeClass[request.status]}`}>
                          {request.status}
                        </span>
                      </td>
                      <td style={{ color: request.assignee_name ? 'inherit' : 'var(--color-text-muted)' }}>
                        {request.assignee_name || 'Unassigned'}
                      </td>
                      <td style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)' }}>
                        {formatDate(request.created_at)}
                      </td>
                      <td>
                        <span className={`badge ${slaBadgeClass[request.sla_status]}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-1)' }}>
                          <SLAIcon size={12} />
                          {request.sla_status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
                {requests.length === 0 && (
                  <tr>
                    <td colSpan={10} style={{ textAlign: 'center', padding: 'var(--space-12)', color: 'var(--color-text-muted)' }}>
                      No requests found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        <div className="pagination">
          <div className="pagination-info">
            Showing {requests.length > 0 ? startItem : 0}-{endItem} of {total} results
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
              <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>Per page:</span>
              <select
                className="filter-select"
                value={filters.page_size || 20}
                onChange={(e) => handleFilterChange('page_size', parseInt(e.target.value))}
                style={{ minWidth: '70px' }}
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>
            <div className="pagination-controls">
              <button
                className="pagination-btn"
                disabled={(filters.page || 1) <= 1}
                onClick={() => handleFilterChange('page', 1)}
              >
                <ChevronsLeft size={16} />
              </button>
              <button
                className="pagination-btn"
                disabled={(filters.page || 1) <= 1}
                onClick={() => handleFilterChange('page', (filters.page || 1) - 1)}
              >
                <ChevronLeft size={16} />
              </button>
              <span style={{ padding: '0 var(--space-3)', fontSize: 'var(--font-size-sm)' }}>
                Page {filters.page || 1} of {totalPages || 1}
              </span>
              <button
                className="pagination-btn"
                disabled={(filters.page || 1) >= totalPages}
                onClick={() => handleFilterChange('page', (filters.page || 1) + 1)}
              >
                <ChevronRight size={16} />
              </button>
              <button
                className="pagination-btn"
                disabled={(filters.page || 1) >= totalPages}
                onClick={() => handleFilterChange('page', totalPages)}
              >
                <ChevronsRight size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bulk Status Modal */}
      {showBulkModal === 'status' && (
        <div className="modal-overlay" onClick={() => setShowBulkModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Update Status</h3>
              <button className="modal-close" onClick={() => setShowBulkModal(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: 'var(--space-4)', color: 'var(--color-text-secondary)' }}>
                Update status for {selectedIds.size} selected request(s)
              </p>
              <div className="form-group">
                <label className="form-label">New Status</label>
                <select
                  className="form-select"
                  value={bulkStatus}
                  onChange={(e) => setBulkStatus(e.target.value as RequestStatus)}
                >
                  <option value="New">New</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Pending">Pending</option>
                  <option value="Resolved">Resolved</option>
                  <option value="Closed">Closed</option>
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowBulkModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleBulkStatusUpdate}>Update</button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Assign Modal */}
      {showBulkModal === 'assign' && (
        <div className="modal-overlay" onClick={() => setShowBulkModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Assign Requests</h3>
              <button className="modal-close" onClick={() => setShowBulkModal(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: 'var(--space-4)', color: 'var(--color-text-secondary)' }}>
                Assign {selectedIds.size} selected request(s) to an agent
              </p>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <select
                  className="form-select"
                  value={bulkAssigneeId}
                  onChange={(e) => setBulkAssigneeId(e.target.value)}
                >
                  <option value="">Select an agent</option>
                  {agents.map(agent => (
                    <option key={agent.id} value={agent.id}>{agent.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowBulkModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleBulkAssign} disabled={!bulkAssigneeId}>Assign</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

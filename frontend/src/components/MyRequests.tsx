import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FileText, Plus, Grid, List, Search } from 'lucide-react';
import { getRequests } from '../api-client';
import type { User, ServiceRequest, RequestStatus, RequestPriority } from '../types';

interface MyRequestsProps {
  user: User;
}

type ViewMode = 'card' | 'list';
type QuickFilter = 'all' | 'open' | 'in_progress' | 'resolved' | 'closed';

export default function MyRequests({ user }: MyRequestsProps) {
  const navigate = useNavigate();
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [viewMode, setViewMode] = useState<ViewMode>('card');
  const [quickFilter, setQuickFilter] = useState<QuickFilter>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'priority' | 'activity'>('newest');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadRequests();
  }, [user.id]);

  const loadRequests = async () => {
    try {
      setIsLoading(true);
      const response = await getRequests({
        requester_id: user.id,
        page_size: 100,
      });
      setRequests(response.items);
    } catch (error) {
      console.error('Failed to load requests:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const filterRequests = () => {
    let filtered = [...requests];

    // Quick filter
    if (quickFilter !== 'all') {
      const statusMap: Record<QuickFilter, RequestStatus[]> = {
        all: [],
        open: ['Open'],
        in_progress: ['In Progress', 'Pending'],
        resolved: ['Resolved'],
        closed: ['Closed', 'Cancelled'],
      };
      filtered = filtered.filter((r) => statusMap[quickFilter].includes(r.status));
    }

    // Search
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (r) =>
          r.title.toLowerCase().includes(query) ||
          r.ticket_id.toLowerCase().includes(query) ||
          r.description.toLowerCase().includes(query)
      );
    }

    // Sort
    switch (sortBy) {
      case 'newest':
        filtered.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        break;
      case 'oldest':
        filtered.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
        break;
      case 'priority':
        const priorityOrder: Record<RequestPriority, number> = { Critical: 0, High: 1, Medium: 2, Low: 3 };
        filtered.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
        break;
      case 'activity':
        filtered.sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
        break;
    }

    return filtered;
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

  const getPriorityBarClass = (priority: RequestPriority) => {
    return priority.toLowerCase();
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const filteredRequests = filterRequests();

  const quickFilterCounts = {
    all: requests.length,
    open: requests.filter((r) => r.status === 'Open').length,
    in_progress: requests.filter((r) => ['In Progress', 'Pending'].includes(r.status)).length,
    resolved: requests.filter((r) => r.status === 'Resolved').length,
    closed: requests.filter((r) => ['Closed', 'Cancelled'].includes(r.status)).length,
  };

  if (isLoading) {
    return (
      <div className="loading-page">
        <div className="loading-spinner" />
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Requests</h1>
          <p className="page-subtitle">
            Track and manage all your service requests in one place.
          </p>
        </div>
        <div className="page-actions">
          <Link to="/requests/new" className="btn btn-primary">
            <Plus size={18} />
            New Request
          </Link>
        </div>
      </div>

      {/* Filters and Controls */}
      <div className="card" style={{ marginBottom: 'var(--spacing-6)' }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: 'var(--spacing-4) var(--spacing-6)',
          borderBottom: '1px solid var(--color-slate-200)',
          gap: 'var(--spacing-4)',
          flexWrap: 'wrap',
        }}>
          {/* Quick Filters */}
          <div style={{ display: 'flex', gap: 'var(--spacing-2)' }}>
            {(['all', 'open', 'in_progress', 'resolved', 'closed'] as QuickFilter[]).map((filter) => (
              <button
                key={filter}
                className={`btn btn-sm ${quickFilter === filter ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setQuickFilter(filter)}
              >
                {filter === 'all' ? 'All' :
                 filter === 'open' ? 'Open' :
                 filter === 'in_progress' ? 'In Progress' :
                 filter === 'resolved' ? 'Resolved' : 'Closed'}
                <span style={{
                  marginLeft: 'var(--spacing-2)',
                  background: quickFilter === filter ? 'rgba(255,255,255,0.2)' : 'var(--color-slate-200)',
                  padding: '0 6px',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: 'var(--font-size-xs)',
                }}>
                  {quickFilterCounts[filter]}
                </span>
              </button>
            ))}
          </div>

          {/* Search and Controls */}
          <div style={{ display: 'flex', gap: 'var(--spacing-3)', alignItems: 'center' }}>
            <div className="search-input-wrapper" style={{ minWidth: '200px' }}>
              <Search size={18} />
              <input
                type="text"
                className="search-input"
                placeholder="Search requests..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <select
              className="filter-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="priority">Priority</option>
              <option value="activity">Last Activity</option>
            </select>

            <div className="view-toggle">
              <button
                className={`view-toggle-btn ${viewMode === 'card' ? 'active' : ''}`}
                onClick={() => setViewMode('card')}
                title="Card View"
              >
                <Grid size={16} />
              </button>
              <button
                className={`view-toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
                onClick={() => setViewMode('list')}
                title="List View"
              >
                <List size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      {filteredRequests.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">
              <FileText size={24} />
            </div>
            <p className="empty-state-title">
              {requests.length === 0 ? "You haven't submitted any requests yet" : 'No requests match your filters'}
            </p>
            <p className="empty-state-text">
              {requests.length === 0
                ? 'Submit a new service request and it will appear here.'
                : 'Try adjusting your filters or search terms.'}
            </p>
            {requests.length === 0 && (
              <Link to="/requests/new" className="btn btn-primary">
                <Plus size={18} />
                Create Request
              </Link>
            )}
          </div>
        </div>
      ) : viewMode === 'card' ? (
        <div className="request-cards-grid">
          {filteredRequests.map((request) => (
            <div
              key={request.id}
              className="request-card"
              onClick={() => navigate(`/requests/${request.id}`)}
            >
              <div className={`request-card-priority-bar ${getPriorityBarClass(request.priority)}`} />
              <div className="request-card-header">
                <span className="request-card-id">{request.ticket_id}</span>
                <span className={`badge ${getStatusBadgeClass(request.status)}`}>
                  {request.status}
                </span>
              </div>
              <div className="request-card-body">
                <h3 className="request-card-title">{request.title}</h3>
                <span className="request-card-category">{request.category_name}</span>
              </div>
              <div className="request-card-footer">
                <span className="request-card-date">{formatTimeAgo(request.created_at)}</span>
                {request.assignee_name && (
                  <div className="request-card-assignee" title={request.assignee_name}>
                    {getInitials(request.assignee_name)}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card">
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Title</th>
                  <th>Status</th>
                  <th>Priority</th>
                  <th>Category</th>
                  <th>Created</th>
                  <th>Assignee</th>
                </tr>
              </thead>
              <tbody>
                {filteredRequests.map((request) => (
                  <tr
                    key={request.id}
                    className="clickable"
                    onClick={() => navigate(`/requests/${request.id}`)}
                  >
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
                        maxWidth: '300px',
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
                      <span className={`badge badge-priority-${request.priority.toLowerCase()}`}>
                        {request.priority}
                      </span>
                    </td>
                    <td style={{ color: 'var(--color-slate-600)', fontSize: 'var(--font-size-sm)' }}>
                      {request.category_name}
                    </td>
                    <td style={{ color: 'var(--color-slate-500)', fontSize: 'var(--font-size-sm)' }}>
                      {formatTimeAgo(request.created_at)}
                    </td>
                    <td>
                      {request.assignee_name || (
                        <span style={{ color: 'var(--color-slate-400)' }}>Unassigned</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FileText, Grid, List, Clock, User as UserIcon } from 'lucide-react';
import { getRequests } from '../api-client';
import type { User, ServiceRequest, RequestStatus, Priority } from '../types';

interface MyRequestsProps {
  user: User;
}

const STATUS_LABELS: Record<RequestStatus, string> = {
  open: 'Open',
  in_progress: 'In Progress',
  pending: 'Pending',
  resolved: 'Resolved',
  closed: 'Closed',
};

const STATUS_PROGRESS: Record<RequestStatus, number> = {
  open: 20,
  in_progress: 50,
  pending: 40,
  resolved: 100,
  closed: 100,
};

type ViewMode = 'card' | 'list';
type SortBy = 'created_at' | 'updated_at' | 'priority';

export default function MyRequests({ user }: MyRequestsProps) {
  const navigate = useNavigate();
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // View and filters
  const [viewMode, setViewMode] = useState<ViewMode>('card');
  const [statusFilter, setStatusFilter] = useState<RequestStatus | ''>('');
  const [priorityFilter, setPriorityFilter] = useState<Priority | ''>('');
  const [sortBy, setSortBy] = useState<SortBy>('created_at');

  useEffect(() => {
    const fetchRequests = async () => {
      setLoading(true);
      try {
        const data = await getRequests(
          {
            status: statusFilter ? [statusFilter] : undefined,
            priority: priorityFilter ? [priorityFilter] : undefined,
          },
          user.id,
          user.role
        );
        
        // Filter to only show user's own requests
        const myRequests = data.filter((r) => r.requester_id === user.id);
        
        // Sort
        const sorted = [...myRequests].sort((a, b) => {
          switch (sortBy) {
            case 'updated_at':
              return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
            case 'priority': {
              const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
              return priorityOrder[a.priority] - priorityOrder[b.priority];
            }
            default:
              return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
          }
        });
        
        setRequests(sorted);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load requests');
      } finally {
        setLoading(false);
      }
    };
    fetchRequests();
  }, [user.id, user.role, statusFilter, priorityFilter, sortBy]);

  const getRelativeTime = (dateStr: string): string => {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString();
  };

  if (loading) {
    return (
      <div className="loading-overlay">
        <div className="spinner" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="empty-state">
        <p className="text-error">{error}</p>
      </div>
    );
  }

  return (
    <div>
      {/* Filter Bar */}
      <div className="filter-bar">
        <div className="flex gap-3" style={{ flex: 1 }}>
          {/* Status Filter */}
          <select
            className="form-select"
            style={{ width: 'auto', minWidth: 140 }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as RequestStatus | '')}
          >
            <option value="">All Statuses</option>
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>

          {/* Priority Filter */}
          <select
            className="form-select"
            style={{ width: 'auto', minWidth: 140 }}
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as Priority | '')}
          >
            <option value="">All Priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>

          {/* Sort */}
          <select
            className="form-select"
            style={{ width: 'auto', minWidth: 160 }}
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortBy)}
          >
            <option value="created_at">Sort by Created</option>
            <option value="updated_at">Sort by Updated</option>
            <option value="priority">Sort by Priority</option>
          </select>
        </div>

        {/* View Toggle */}
        <div className="flex gap-1">
          <button
            className={`btn btn-icon ${viewMode === 'card' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setViewMode('card')}
            title="Card View"
          >
            <Grid size={18} />
          </button>
          <button
            className={`btn btn-icon ${viewMode === 'list' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setViewMode('list')}
            title="List View"
          >
            <List size={18} />
          </button>
        </div>
      </div>

      {requests.length === 0 ? (
        <div className="empty-state">
          <FileText size={64} className="empty-state-icon" />
          <h2 className="empty-state-title">No Requests Found</h2>
          <p className="empty-state-description">
            {statusFilter || priorityFilter
              ? 'Try adjusting your filters'
              : "You haven't created any service requests yet."}
          </p>
          <Link to="/requests/new" className="btn btn-primary">
            Create New Request
          </Link>
        </div>
      ) : viewMode === 'card' ? (
        <div className="request-cards-grid">
          {requests.map((request) => (
            <div
              key={request.id}
              className="request-card"
              onClick={() => navigate(`/requests/${request.id}`)}
            >
              <div className="request-card-header">
                <span className="request-card-id">{request.ticket_id}</span>
                <span className={`badge badge-${request.status.replace('_', '-')}`}>
                  {STATUS_LABELS[request.status]}
                </span>
              </div>
              <h3 className="request-card-title">{request.title}</h3>
              <div className="request-card-progress">
                <div className="progress-bar">
                  <div
                    className={`progress-fill ${request.status === 'resolved' ? 'resolved' : ''}`}
                    style={{ width: `${STATUS_PROGRESS[request.status]}%` }}
                  />
                </div>
              </div>
              <div className="request-card-meta">
                <span className={`badge badge-priority-${request.priority}`}>
                  {request.priority}
                </span>
                <span className="request-card-category">
                  {request.category?.name || 'Uncategorized'}
                </span>
                <span className="request-card-date">
                  <Clock size={12} style={{ marginRight: 4 }} />
                  {getRelativeTime(request.updated_at)}
                </span>
              </div>
              {request.assignee && (
                <div
                  className="flex gap-2 mt-3"
                  style={{ alignItems: 'center', fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-500)' }}
                >
                  <UserIcon size={12} />
                  <span>
                    {request.assignee.first_name} {request.assignee.last_name}
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="card">
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Ticket ID</th>
                  <th>Title</th>
                  <th>Status</th>
                  <th>Priority</th>
                  <th>Category</th>
                  <th>Assignee</th>
                  <th>Last Updated</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((request) => (
                  <tr
                    key={request.id}
                    className="clickable"
                    onClick={() => navigate(`/requests/${request.id}`)}
                  >
                    <td style={{ fontWeight: 500 }}>{request.ticket_id}</td>
                    <td className="truncate" style={{ maxWidth: 250 }}>
                      {request.title}
                    </td>
                    <td>
                      <span className={`badge badge-${request.status.replace('_', '-')}`}>
                        {STATUS_LABELS[request.status]}
                      </span>
                    </td>
                    <td>
                      <span className={`badge badge-priority-${request.priority}`}>
                        {request.priority}
                      </span>
                    </td>
                    <td>{request.category?.name || '-'}</td>
                    <td>
                      {request.assignee
                        ? `${request.assignee.first_name} ${request.assignee.last_name}`
                        : <span className="text-muted">Unassigned</span>}
                    </td>
                    <td className="text-muted">{getRelativeTime(request.updated_at)}</td>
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

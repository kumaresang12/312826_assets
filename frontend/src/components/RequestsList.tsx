import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Plus } from 'lucide-react';
import { getRequests } from '../api-client';
import type { Request, Status, Priority, Category } from '../types';
import { CATEGORY_LABELS, PRIORITY_LABELS, STATUS_LABELS } from '../types';

type StatusFilter = Status | 'all';

function RequestsList() {
  const navigate = useNavigate();
  const [requests, setRequests] = useState<Request[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [priorityFilter, setPriorityFilter] = useState<Priority | ''>('');
  const [categoryFilter, setCategoryFilter] = useState<Category | ''>('');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadRequests();
  }, [statusFilter, priorityFilter, categoryFilter, searchQuery]);

  const loadRequests = async () => {
    try {
      const data = await getRequests({
        status: statusFilter === 'all' ? undefined : statusFilter,
        priority: priorityFilter || undefined,
        category: categoryFilter || undefined,
        search: searchQuery || undefined,
      });
      setRequests(data);
    } catch (error) {
      console.error('Failed to load requests:', error);
    } finally {
      setLoading(false);
    }
  };

  const getInitials = (name: string): string => {
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  const getAvatarColor = (name: string): string => {
    const colors = ['avatar-purple', 'avatar-green', 'avatar-pink', 'avatar-blue'];
    const index = name.charCodeAt(0) % colors.length;
    return colors[index];
  };

  const formatTimeAgo = (dateStr: string): string => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);

    if (diffDays > 0) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    if (diffHours > 0) return `${diffHours} hr${diffHours > 1 ? 's' : ''} ago`;
    return 'Just now';
  };

  const formatDate = (dateStr: string): string => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) +
      ', ' + date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
  };

  const getSlaDisplay = (request: Request): { text: string; className: string } => {
    if (request.status === 'resolved') {
      return { text: '✓ Done', className: 'sla-done' };
    }
    if (request.status === 'closed') {
      return { text: 'Closed', className: 'sla-normal' };
    }

    const deadline = new Date(request.sla_deadline);
    const now = new Date();
    const diffMs = deadline.getTime() - now.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);

    if (diffMs < 0) {
      return { text: '⚠ Overdue', className: 'sla-critical' };
    }
    if (diffHours < 2) {
      return { text: `⚠ ${diffHours}h left`, className: 'sla-critical' };
    }
    if (diffHours < 8) {
      return { text: `${diffHours}h left`, className: 'sla-warning' };
    }
    if (diffDays > 0) {
      return { text: `${diffDays}d left`, className: 'sla-normal' };
    }
    return { text: `${diffHours}h left`, className: 'sla-normal' };
  };

  const statusTabs: { value: StatusFilter; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'open', label: 'Open' },
    { value: 'in_progress', label: 'In Progress' },
    { value: 'resolved', label: 'Resolved' },
    { value: 'closed', label: 'Closed' },
  ];

  // Calculate stats
  const stats = {
    total: requests.length,
    open: requests.filter(r => r.status === 'open').length,
    inProgress: requests.filter(r => r.status === 'in_progress').length,
    resolved: requests.filter(r => r.status === 'resolved').length,
    critical: requests.filter(r => r.priority === 'critical').length,
    breached: requests.filter(r => {
      if (r.status === 'resolved' || r.status === 'closed') return false;
      return new Date(r.sla_deadline) < new Date();
    }).length,
  };

  if (loading) {
    return (
      <>
        <header className="main-header">
          <h1 className="main-header-title">All Requests</h1>
        </header>
        <div style={{ padding: 'var(--spacing-2xl)', color: 'var(--color-text-muted)' }}>
          Loading...
        </div>
      </>
    );
  }

  return (
    <>
      <header className="main-header">
        <h1 className="main-header-title">All Requests</h1>
        <div className="main-header-actions">
          <div className="search-input">
            <Search className="icon-sm" style={{ color: 'var(--color-text-light)' }} />
            <input
              type="text"
              placeholder="Search tickets…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Link to="/requests/new" className="btn btn-primary">
            <Plus className="icon-sm" />
            Raise request
          </Link>
        </div>
      </header>

      {/* Status tabs and filters */}
      <div className="tabs">
        {statusTabs.map(tab => (
          <button
            key={tab.value}
            className={`tab ${statusFilter === tab.value ? 'active' : ''} ${tab.value === 'all' && statusFilter === 'all' ? 'tab-pill' : ''}`}
            onClick={() => setStatusFilter(tab.value)}
          >
            {tab.label}
          </button>
        ))}
        <div className="filters">
          <select
            className="filter-dropdown"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as Priority | '')}
          >
            <option value="">Priority ▾</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <select
            className="filter-dropdown"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as Category | '')}
          >
            <option value="">Category ▾</option>
            <option value="infrastructure">Infrastructure</option>
            <option value="email_comms">Email / Comms</option>
            <option value="network">Network</option>
            <option value="hardware">Hardware</option>
            <option value="onboarding">Onboarding</option>
            <option value="software">Software</option>
            <option value="facilities">Facilities</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="table-container">
        <div className="table-header" style={{ gridTemplateColumns: '100px 1fr 120px 80px 90px 120px 100px 80px' }}>
          <div className="table-header-cell">TICKET ID</div>
          <div className="table-header-cell">TITLE</div>
          <div className="table-header-cell">CATEGORY</div>
          <div className="table-header-cell">PRIORITY</div>
          <div className="table-header-cell">STATUS</div>
          <div className="table-header-cell">ASSIGNEE</div>
          <div className="table-header-cell">CREATED</div>
          <div className="table-header-cell">SLA</div>
        </div>

        {requests.map(request => {
          const sla = getSlaDisplay(request);
          const isCriticalRow = request.priority === 'critical' && request.status !== 'resolved' && request.status !== 'closed';

          return (
            <div
              key={request.id}
              className={`table-row table-row-with-priority ${isCriticalRow ? 'table-row-critical' : ''}`}
              style={{ gridTemplateColumns: '100px 1fr 120px 80px 90px 120px 100px 80px' }}
              onClick={() => navigate(`/requests/${request.id}/assign`)}
            >
              <div className={`priority-stripe priority-stripe-${request.priority}`} />
              <div className="table-cell table-cell-primary">{request.ticket_id}</div>
              <div className="table-cell">
                <div className="table-cell-title">{request.title}</div>
                <div className="table-cell-subtitle">
                  Reported by: {request.reporter_name} · {formatTimeAgo(request.created_at)}
                </div>
              </div>
              <div className="table-cell">{CATEGORY_LABELS[request.category]}</div>
              <div className="table-cell">
                <span className={`badge badge-${request.priority}`}>
                  {PRIORITY_LABELS[request.priority]}
                </span>
              </div>
              <div className="table-cell">
                <span className={`badge badge-${request.status.replace('_', '-')}`}>
                  {STATUS_LABELS[request.status]}
                </span>
              </div>
              <div className="table-cell">
                {request.assignee_name ? (
                  <div className="assignee-cell">
                    <div className={`avatar ${getAvatarColor(request.assignee_name)}`}>
                      {getInitials(request.assignee_name)}
                    </div>
                    <span>{request.assignee_name}</span>
                  </div>
                ) : (
                  <span className="table-cell-muted">Unassigned</span>
                )}
              </div>
              <div className="table-cell table-cell-muted">{formatDate(request.created_at)}</div>
              <div className={`table-cell sla-indicator ${sla.className}`}>{sla.text}</div>
            </div>
          );
        })}
      </div>

      {/* Footer stats */}
      <div className="table-footer">
        <div className="table-footer-stat">
          <span className="table-footer-stat-label">Total tickets</span>
          <span className="table-footer-stat-value">{stats.total}</span>
        </div>
        <div className="table-footer-divider" />
        <div className="table-footer-stat">
          <span className="table-footer-stat-label">Open</span>
          <span className="table-footer-stat-value primary">{stats.open}</span>
        </div>
        <div className="table-footer-divider" />
        <div className="table-footer-stat">
          <span className="table-footer-stat-label">In Progress</span>
          <span className="table-footer-stat-value warning">{stats.inProgress}</span>
        </div>
        <div className="table-footer-divider" />
        <div className="table-footer-stat">
          <span className="table-footer-stat-label">Resolved</span>
          <span className="table-footer-stat-value success">{stats.resolved}</span>
        </div>
        <div className="table-footer-divider" />
        <div className="table-footer-stat">
          <span className="table-footer-stat-label">Critical</span>
          <span className="table-footer-stat-value danger">{stats.critical}</span>
        </div>
        <div className="table-footer-divider" />
        <div className="table-footer-stat">
          <span className="table-footer-stat-label">SLA breached</span>
          <span className="table-footer-stat-value danger">{stats.breached}</span>
        </div>
      </div>
    </>
  );
}

export default RequestsList;

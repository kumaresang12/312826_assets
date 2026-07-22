/**
 * My Requests Screen Component
 * Shows employee's own requests in a card view
 */

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Clock, Filter, CheckCircle, AlertCircle, XCircle, FolderOpen } from 'lucide-react';
import type { ServiceRequestSummary, User, RequestStatus } from '../types';
import { getRequests, getRequestCount } from '../api-client';

interface MyRequestsProps {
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

const statusProgress: Record<string, number> = {
  'New': 10,
  'In Progress': 40,
  'Pending': 60,
  'Resolved': 90,
  'Closed': 100,
};

const slaIcons: Record<string, typeof CheckCircle> = {
  'On Track': CheckCircle,
  'At Risk': AlertCircle,
  'Breached': XCircle,
};

const slaColors: Record<string, string> = {
  'On Track': 'var(--color-success-600)',
  'At Risk': 'var(--color-warning-600)',
  'Breached': 'var(--color-error-600)',
};

export default function MyRequests({ user }: MyRequestsProps) {
  const [requests, setRequests] = useState<ServiceRequestSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState<RequestStatus | 'all'>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'priority'>('recent');

  useEffect(() => {
    loadRequests();
  }, [user.id, statusFilter]);

  const loadRequests = async () => {
    setLoading(true);
    try {
      const filters = {
        requester_id: user.id,
        ...(statusFilter !== 'all' && { status: statusFilter }),
        page_size: 100,
        sort_by: 'created_at',
        sort_order: 'desc' as const,
      };
      const [requestData, countData] = await Promise.all([
        getRequests(filters),
        getRequestCount({ requester_id: user.id }),
      ]);
      setRequests(requestData);
      setTotal(countData.total);
    } catch (error) {
      console.error('Failed to load requests:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatTimeAgo = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} minutes ago`;
    if (diffHours < 24) return `${diffHours} hours ago`;
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  // Sort requests
  const sortedRequests = [...requests].sort((a, b) => {
    if (sortBy === 'priority') {
      const priorityOrder = { 'Critical': 0, 'High': 1, 'Medium': 2, 'Low': 3 };
      return (priorityOrder[a.priority] || 4) - (priorityOrder[b.priority] || 4);
    }
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Requests</h1>
          <p className="page-subtitle">Track and manage your service requests</p>
        </div>
        <div className="page-actions">
          <Link to="/requests/new" className="btn btn-primary">
            <Plus size={18} />
            New Request
          </Link>
        </div>
      </div>

      {/* Filter Bar */}
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'space-between',
        marginBottom: 'var(--space-6)',
        flexWrap: 'wrap',
        gap: 'var(--space-4)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
          <div className="filter-group">
            <Filter size={16} style={{ color: 'var(--color-text-muted)' }} />
            <label className="filter-label">Filter:</label>
            <select
              className="filter-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as RequestStatus | 'all')}
            >
              <option value="all">All</option>
              <option value="New">New</option>
              <option value="In Progress">In Progress</option>
              <option value="Pending">Pending</option>
              <option value="Resolved">Resolved</option>
              <option value="Closed">Closed</option>
            </select>
          </div>

          <div className="filter-group">
            <label className="filter-label">Sort by:</label>
            <select
              className="filter-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'recent' | 'priority')}
            >
              <option value="recent">Most Recent</option>
              <option value="priority">Priority</option>
            </select>
          </div>
        </div>

        <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
          Showing {sortedRequests.length} of {total} requests
        </span>
      </div>

      {/* Request Cards */}
      {loading ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '300px' }}>
          <div className="loading-spinner" style={{ width: '40px', height: '40px' }} />
        </div>
      ) : sortedRequests.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">
              <FolderOpen size={32} />
            </div>
            <h3 className="empty-state-title">No requests found</h3>
            <p className="empty-state-message">
              {statusFilter === 'all' 
                ? "You haven't submitted any service requests yet."
                : `No requests with status "${statusFilter}" found.`}
            </p>
            <Link to="/requests/new" className="btn btn-primary">
              <Plus size={18} />
              Create New Request
            </Link>
          </div>
        </div>
      ) : (
        <div className="request-card-grid">
          {sortedRequests.map(request => {
            const SLAIcon = slaIcons[request.sla_status];
            return (
              <Link 
                key={request.id} 
                to={`/requests/${request.id}`}
                style={{ textDecoration: 'none' }}
              >
                <div className="request-card">
                  <div className="request-card-header">
                    <span className="request-card-id">{request.id}</span>
                    <span className={`badge ${priorityBadgeClass[request.priority]}`}>
                      {request.priority}
                    </span>
                  </div>
                  
                  <h3 className="request-card-title">{request.title}</h3>
                  
                  <div className="request-card-meta">
                    <span className="request-card-category">{request.category}</span>
                    <span className={`badge ${statusBadgeClass[request.status]}`}>
                      {request.status}
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div className="request-card-progress">
                    <div style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'space-between',
                      marginBottom: 'var(--space-2)',
                      fontSize: 'var(--font-size-xs)',
                      color: 'var(--color-text-muted)',
                    }}>
                      <span>Progress</span>
                      <span>{statusProgress[request.status]}%</span>
                    </div>
                    <div className="progress-bar">
                      <div 
                        className="progress-bar-fill" 
                        style={{ width: `${statusProgress[request.status]}%` }}
                      />
                    </div>
                  </div>

                  <div className="request-card-footer">
                    <span className="request-card-time" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
                      <Clock size={12} />
                      {formatTimeAgo(request.created_at)}
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)', color: slaColors[request.sla_status] }}>
                      <SLAIcon size={14} />
                      <span style={{ fontSize: 'var(--font-size-xs)' }}>{request.sla_status}</span>
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

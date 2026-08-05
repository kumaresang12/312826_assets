import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, Plus, AlertTriangle, Check, Clock } from 'lucide-react';
import { getRequests } from '../api-client';
import type { RequestListResponse, RequestStatus, RequestListItem } from '../types';

export default function RequestsList() {
  const [data, setData] = useState<RequestListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<RequestStatus | 'All'>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [limit] = useState(10);
  
  useEffect(() => {
    loadRequests();
  }, [activeTab, searchTerm, currentPage]);
  
  const loadRequests = async () => {
    try {
      setLoading(true);
      const params: Record<string, unknown> = {
        page: currentPage,
        limit,
      };
      if (activeTab !== 'All') {
        params.status = activeTab;
      }
      if (searchTerm) {
        params.q = searchTerm;
      }
      const result = await getRequests(params as Parameters<typeof getRequests>[0]);
      setData(result);
    } catch (error) {
      console.error('Failed to load requests:', error);
    } finally {
      setLoading(false);
    }
  };
  
  const tabs: Array<{ key: RequestStatus | 'All'; label: string; count?: number }> = [
    { key: 'All', label: 'All', count: data?.stats.total },
    { key: 'Open', label: 'Open', count: data?.stats.open },
    { key: 'In Progress', label: 'In Progress', count: data?.stats.in_progress },
    { key: 'Resolved', label: 'Resolved', count: data?.stats.resolved },
    { key: 'Closed', label: 'Closed', count: data?.stats.closed },
  ];
  
  const getStatusBadgeClass = (status: RequestStatus) => {
    switch (status) {
      case 'Open': return 'badge-status-open';
      case 'In Progress': return 'badge-status-in-progress';
      case 'Resolved': return 'badge-status-resolved';
      case 'Closed': return 'badge-status-closed';
      default: return '';
    }
  };
  
  const getPriorityBadgeClass = (priority: string) => {
    switch (priority) {
      case 'Critical': return 'badge-priority-critical';
      case 'High': return 'badge-priority-high';
      case 'Medium': return 'badge-priority-medium';
      case 'Low': return 'badge-priority-low';
      default: return '';
    }
  };
  
  const getSLAIndicator = (item: RequestListItem) => {
    switch (item.sla_status) {
      case 'breached':
        return (
          <span className="sla-indicator sla-breached">
            <AlertTriangle size={14} />
            {item.sla_time_remaining}
          </span>
        );
      case 'at_risk':
        return (
          <span className="sla-indicator sla-at-risk">
            <Clock size={14} />
            {item.sla_time_remaining}
          </span>
        );
      case 'done':
        return (
          <span className="sla-indicator sla-done">
            <Check size={14} />
            Done
          </span>
        );
      default:
        return (
          <span className="sla-indicator sla-ok">
            <Clock size={14} />
            {item.sla_time_remaining}
          </span>
        );
    }
  };
  
  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);
    
    if (diffDays > 0) return `${diffDays}d ago`;
    if (diffHours > 0) return `${diffHours}h ago`;
    return 'Just now';
  };
  
  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };
  
  const totalPages = Math.ceil((data?.total || 0) / limit);
  
  return (
    <div>
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h1 className="page-title">All Requests</h1>
          </div>
          <div className="page-actions">
            <Link to="/raise-request" className="btn btn-primary">
              <Plus size={16} />
              Raise request
            </Link>
          </div>
        </div>
      </div>
      
      {/* Search */}
      <div className="card" style={{ marginBottom: 'var(--space-4)' }}>
        <div className="card-body" style={{ padding: 'var(--space-4)' }}>
          <div className="search-input-wrapper">
            <Search />
            <input
              type="text"
              className="search-input"
              placeholder="Search tickets..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>
        </div>
      </div>
      
      {/* Tabs */}
      <div className="tabs">
        {tabs.map(tab => (
          <button
            key={tab.key}
            className={`tab ${activeTab === tab.key ? 'active' : ''}`}
            onClick={() => {
              setActiveTab(tab.key);
              setCurrentPage(1);
            }}
          >
            {tab.label}
            {tab.count !== undefined && (
              <span className="tab-count">{tab.count}</span>
            )}
          </button>
        ))}
      </div>
      
      {/* Table */}
      <div className="card">
        {loading ? (
          <div className="loading-page">
            <div className="loading-spinner" />
          </div>
        ) : (
          <>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Ticket ID</th>
                    <th>Title</th>
                    <th>Category</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Assignee</th>
                    <th>Created</th>
                    <th>SLA</th>
                  </tr>
                </thead>
                <tbody>
                  {data?.items.length === 0 ? (
                    <tr>
                      <td colSpan={8}>
                        <div className="empty-state">
                          <p className="empty-state-description">No requests found</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    data?.items.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <Link to={`/requests/${item.id}`} style={{ fontWeight: 'var(--font-weight-medium)' }}>
                            #{item.ticket_id}
                          </Link>
                        </td>
                        <td>
                          <div>
                            <Link to={`/requests/${item.id}`} style={{ color: 'var(--text-primary)', fontWeight: 'var(--font-weight-medium)' }}>
                              {item.title}
                            </Link>
                            <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-tertiary)' }}>
                              Reported by: {item.reported_by_name} · {formatTimeAgo(item.created_at)}
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className="skill-tag">{item.category}</span>
                        </td>
                        <td>
                          <span className={`badge ${getPriorityBadgeClass(item.priority)}`}>
                            {item.priority}
                          </span>
                        </td>
                        <td>
                          <span className={`badge ${getStatusBadgeClass(item.status)}`}>
                            {item.status}
                          </span>
                        </td>
                        <td>
                          {item.assignee_name ? (
                            <div className="flex items-center gap-2">
                              <div className="sidebar-user-avatar" style={{ width: '28px', height: '28px', fontSize: 'var(--font-size-xs)' }}>
                                {getInitials(item.assignee_name)}
                              </div>
                              <span style={{ fontSize: 'var(--font-size-sm)' }}>{item.assignee_name}</span>
                            </div>
                          ) : (
                            <span style={{ color: 'var(--text-tertiary)' }}>Unassigned</span>
                          )}
                        </td>
                        <td style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>
                          {formatTimeAgo(item.created_at)}
                        </td>
                        <td>
                          {getSLAIndicator(item)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            
            <div className="table-footer">
              <div>
                <span style={{ marginRight: 'var(--space-4)' }}>Total: {data?.stats.total || 0}</span>
                <span style={{ marginRight: 'var(--space-4)' }}>Open: {data?.stats.open || 0}</span>
                <span style={{ marginRight: 'var(--space-4)' }}>In Progress: {data?.stats.in_progress || 0}</span>
                {(data?.stats.sla_breached || 0) > 0 && (
                  <span className="sla-breached">
                    <AlertTriangle size={14} style={{ display: 'inline', marginRight: '4px' }} />
                    SLA Breached: {data?.stats.sla_breached}
                  </span>
                )}
              </div>
              
              {totalPages > 1 && (
                <div className="pagination">
                  <button 
                    className="pagination-btn"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage(p => p - 1)}
                  >
                    ‹
                  </button>
                  {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map(page => (
                    <button
                      key={page}
                      className={`pagination-btn ${currentPage === page ? 'active' : ''}`}
                      onClick={() => setCurrentPage(page)}
                    >
                      {page}
                    </button>
                  ))}
                  <button 
                    className="pagination-btn"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage(p => p + 1)}
                  >
                    ›
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

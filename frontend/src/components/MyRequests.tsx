import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Clock } from 'lucide-react';
import { getRequests } from '../api-client';
import type { RequestListItem, User, RequestStatus } from '../types';

interface MyRequestsProps {
  user: User;
}

const statusLabels: Record<RequestStatus, string> = {
  open: 'Open',
  in_progress: 'In Progress',
  pending: 'Pending',
  resolved: 'Resolved',
  closed: 'Closed',
};

const progressByStatus: Record<RequestStatus, number> = {
  open: 10,
  in_progress: 50,
  pending: 65,
  resolved: 90,
  closed: 100,
};

const progressColors: Record<RequestStatus, string> = {
  open: 'var(--color-info-500)',
  in_progress: 'var(--color-warning-500)',
  pending: 'var(--color-warning-600)',
  resolved: 'var(--color-success-500)',
  closed: 'var(--color-slate-500)',
};

export default function MyRequests({ user }: MyRequestsProps) {
  const navigate = useNavigate();
  const [requests, setRequests] = useState<RequestListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<RequestStatus | 'all'>('all');

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const data = await getRequests({ requester_id: user.id });
        setRequests(data);
      } catch (error) {
        console.error('Failed to fetch requests:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user.id]);

  const filteredRequests =
    activeTab === 'all' ? requests : requests.filter((r) => r.status === activeTab);

  const statusCounts = requests.reduce((acc, req) => {
    acc[req.status] = (acc[req.status] || 0) + 1;
    return acc;
  }, {} as Record<RequestStatus, number>);

  const formatTime = (date: string) => {
    const d = new Date(date);
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const formatTimeAgo = (date: string) => {
    const d = new Date(date);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));

    if (hours < 1) return 'Just now';
    if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    const days = Math.floor(hours / 24);
    return `${days} day${days > 1 ? 's' : ''} ago`;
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
      {/* Tabs */}
      <div className="tabs">
        <button
          className={`tab ${activeTab === 'all' ? 'active' : ''}`}
          onClick={() => setActiveTab('all')}
        >
          All
          <span className="tab-count">{requests.length}</span>
        </button>
        <button
          className={`tab ${activeTab === 'open' ? 'active' : ''}`}
          onClick={() => setActiveTab('open')}
        >
          Open
          <span className="tab-count">{statusCounts.open || 0}</span>
        </button>
        <button
          className={`tab ${activeTab === 'in_progress' ? 'active' : ''}`}
          onClick={() => setActiveTab('in_progress')}
        >
          In Progress
          <span className="tab-count">{statusCounts.in_progress || 0}</span>
        </button>
        <button
          className={`tab ${activeTab === 'resolved' ? 'active' : ''}`}
          onClick={() => setActiveTab('resolved')}
        >
          Resolved
          <span className="tab-count">{statusCounts.resolved || 0}</span>
        </button>
        <button
          className={`tab ${activeTab === 'closed' ? 'active' : ''}`}
          onClick={() => setActiveTab('closed')}
        >
          Closed
          <span className="tab-count">{statusCounts.closed || 0}</span>
        </button>
      </div>

      {/* Cards Grid */}
      {filteredRequests.length === 0 ? (
        <div className="empty-state">
          <FileText size={64} className="empty-state-icon" />
          <div className="empty-state-title">No requests found</div>
          <div className="empty-state-description">
            {activeTab === 'all'
              ? "You haven't submitted any requests yet."
              : `You don't have any ${statusLabels[activeTab as RequestStatus].toLowerCase()} requests.`}
          </div>
          <button className="btn btn-primary" onClick={() => navigate('/new-request')}>
            Submit a Request
          </button>
        </div>
      ) : (
        <div className="request-cards-grid">
          {filteredRequests.map((request) => (
            <div
              key={request.id}
              className="request-card"
              onClick={() => navigate(`/requests/${request.id}`)}
            >
              <div className="request-card-header">
                <div>
                  <div className="request-card-id">{request.ticket_id}</div>
                  <div className="request-card-title">{request.title}</div>
                </div>
                <span className={`priority-badge ${request.priority}`}>
                  {request.priority}
                </span>
              </div>

              <div className="request-card-meta">
                <span className={`status-badge ${request.status}`}>
                  {statusLabels[request.status]}
                </span>
                <span>{request.category_name}</span>
              </div>

              <div className="request-card-progress">
                <div
                  className="request-card-progress-bar"
                  style={{
                    width: `${progressByStatus[request.status]}%`,
                    backgroundColor: progressColors[request.status],
                  }}
                />
              </div>

              <div className="request-card-footer">
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
                  <Clock size={12} />
                  Updated {formatTimeAgo(request.updated_at)}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
                  Created {formatTime(request.created_at)}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

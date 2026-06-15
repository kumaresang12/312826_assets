import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_recent_activity } from '../api-client';
import type { RecentActivityResponse, ActivityItem } from '../types';
export default function ActivityPage() {
  const navigate = useNavigate();
  const [activity, setActivity] = useState<RecentActivityResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [limit, setLimit] = useState(20);
  const loadActivity = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_recent_activity(limit);
      setActivity(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadActivity();
  }, [limit]);
  const getActionIcon = (action: string) => {
    switch (action) {
      case 'CREATED': return 'created';
      case 'UPDATED': return 'updated';
      case 'STATUS_CHANGED': return 'status';
      case 'ASSIGNED':
      case 'UNASSIGNED': return 'assigned';
      case 'DELETED': return 'deleted';
      default: return 'updated';
    }
  };
  const getActionEmoji = (action: string) => {
    switch (action) {
      case 'CREATED': return '✨';
      case 'UPDATED': return '✏️';
      case 'STATUS_CHANGED': return '🔄';
      case 'ASSIGNED': return '👤';
      case 'UNASSIGNED': return '👤';
      case 'DELETED': return '🗑️';
      default: return '📝';
    }
  };
  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };
  if (loading) {
    return (
      <div>
        <div className="page-header">
          <div>
            <h1 className="page-title">Activity</h1>
            <p className="page-subtitle">Recent task activity across your workspace</p>
          </div>
        </div>
        <div className="card">
          <div className="card-body">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="skeleton-row">
                <div className="loading-skeleton" style={{ width: 40, height: 40, borderRadius: '50%' }} />
                <div style={{ flex: 1 }}>
                  <div className="loading-skeleton" style={{ width: '80%', height: 16, marginBottom: 8 }} />
                  <div className="loading-skeleton" style={{ width: '40%', height: 12 }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }
  if (error) {
    return (
      <div className="empty-state">
        <div className="empty-icon">⚠️</div>
        <div className="empty-title">Failed to load activity</div>
        <div className="empty-text">{error}</div>
        <button className="btn btn-primary" onClick={loadActivity}>Retry</button>
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Activity</h1>
          <p className="page-subtitle">Recent task activity across your workspace</p>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <select className="filter-select" value={limit} onChange={(e) => setLimit(Number(e.target.value))}>
            <option value={10}>Last 10</option>
            <option value={20}>Last 20</option>
            <option value={50}>Last 50</option>
          </select>
          <button className="btn btn-secondary" onClick={loadActivity}>🔄 Refresh</button>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          {activity?.items && activity.items.length > 0 ? (
            <div className="activity-list">
              {activity.items.map((item: ActivityItem) => (
                <div key={item.id} className="activity-item" onClick={() => navigate(`/tasks/${item.task_id}`)}>
                  <div className={`activity-icon ${getActionIcon(item.action)}`}>
                    {getActionEmoji(item.action)}
                  </div>
                  <div className="activity-content">
                    <div className="activity-text">
                      <strong>{item.user.name}</strong>{' '}
                      {item.action.toLowerCase().replace('_', ' ')} task{' '}
                      <strong>"{item.task_title}"</strong>
                      {item.description && <span> — {item.description}</span>}
                    </div>
                    <div className="activity-time">{formatTime(item.timestamp)}</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-icon">📭</div>
              <div className="empty-title">No recent activity</div>
              <div className="empty-text">Activity will appear here as tasks are created and updated</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
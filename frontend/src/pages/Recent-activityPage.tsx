import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_recent_activity } from '../api-client';
import type { RecentActivityItem } from '../types';
export default function RecentActivityPage() {
  const navigate = useNavigate();
  const [activity, setActivity] = useState<RecentActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const load = async () => {
      try {
        const res = await get_recent_activity(50);
        setActivity(res.items);
      } catch { /* ignore */ }
      finally { setLoading(false); }
    };
    load();
  }, []);
  const formatTime = (dateStr: string) => {
    const d = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
  };
  if (loading) return <div className="loading">Loading activity...</div>;
  return (
    <div>
      <h1 className="page-title">Recent Activity</h1>
      <div className="card">
        {activity.length === 0 ? (
          <div className="empty-state">No recent activity</div>
        ) : (
          <div className="activity-list">
            {activity.map(item => (
              <div
                key={item.id}
                className="activity-item"
                onClick={() => item.task_id && navigate(`/tasks/${item.task_id}`)}
              >
                <div className="activity-time">{formatTime(item.created_at)}</div>
                <div className="activity-content">
                  <div className="activity-desc">
                    {item.user_name && <strong>{item.user_name}</strong>} {item.description}
                    {item.task_title && <span className="activity-task"> — {item.task_title}</span>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_recent_activity } from '../api-client';
import type { ActivityItem } from '../types';

export default function RecentActivityPage() {
  const navigate = useNavigate();
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await get_recent_activity(50);
        setActivity(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const formatTime = (ts: string) => {
    const d = new Date(ts);
    return d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  if (loading) return <div className="loading">Loading recent activity...</div>;
  if (error) return <div className="empty-state"><p className="empty-state-text">Error: {error}</p></div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Recent Activity</h1>
      </div>
      <div className="card">
        <div className="activity-list">
          {activity.length === 0 ? (
            <p style={{ color: 'var(--color-gray-500)', padding: '1rem 0' }}>No recent activity</p>
          ) : (
            activity.map((a) => (
              <div
                key={a.id}
                className="activity-item"
                onClick={() => navigate(`/${a.entity_type === 'component' ? 'components' : 'tasks'}/${a.entity_id}`)}
              >
                <div className={`activity-icon ${a.entity_type}`}>
                  {a.entity_type === 'component' ? '🧩' : '✅'}
                </div>
                <div className="activity-content">
                  <div className="activity-title">{a.description}</div>
                  <div className="activity-time">{formatTime(a.timestamp)}</div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
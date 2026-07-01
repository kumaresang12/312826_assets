import { useState, useEffect } from 'react';
import { get_recent_activities } from '../api-client';
import type { ActivityResponse } from '../types';
export default function ActivitiesPage() {
  const [activities, setActivities] = useState<ActivityResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try { const res = await get_recent_activities(50); setActivities(res.items); }
      catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, []);
  const formatTime = (iso: string) => new Date(iso).toLocaleString();
  if (loading) return <div className="spinner" />;
  if (error) return <div className="card" style={{ color: 'var(--error)' }}>Error: {error}</div>;
  return (
    <div>
      <h2 className="page-title" style={{ marginBottom: 24 }}>Activities</h2>
      <div className="card">
        {activities.length === 0 ? (
          <div className="empty-state"><div className="empty-icon">📋</div><div className="empty-title">No activities</div></div>
        ) : (
          <div className="activities-list">
            {activities.map(a => (
              <div key={a.id} className="activity-item">
                <div className="activity-content">
                  <div className="activity-desc">{a.description}</div>
                  <div className="activity-time">{a.user_name && `${a.user_name} · `}{formatTime(a.created_at)}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
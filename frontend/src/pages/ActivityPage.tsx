import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { get_request_activity } from '../api-client';
import type { ActivityLog } from '../types';

export default function ActivityPage() {
  const { id } = useParams<{ id: string }>();
  const [activity, setActivity] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const res = await get_request_activity(id);
        setActivity(res.items);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  if (loading) return <div>Loading activity...</div>;
  return (
    <div>
      <h1 className="page-title">Activity Log</h1>
      <div className="card">
        <div className="activity-list">
          {activity.map(a => (
            <div key={a.id} className="activity-item">
              <div className="activity-icon">
                <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              </div>
              <div className="activity-content">
                <p className="activity-text"><strong>{a.user_name}</strong> {a.action}</p>
                {a.old_value && a.new_value && <p style={{ fontSize: 12, color: 'var(--gray-500)' }}>{a.old_value} → {a.new_value}</p>}
                <span className="activity-time">{new Date(a.created_at).toLocaleString()}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
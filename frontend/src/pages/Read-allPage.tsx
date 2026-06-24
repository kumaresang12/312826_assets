import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { mark_all_notifications_read } from '../api-client';
export default function ReadAllPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [count, setCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const markAll = async () => {
      try {
        const result = await mark_all_notifications_read();
        setCount(result.updated_count);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };
    markAll();
  }, []);
  if (loading) return <div className="loading">Marking all notifications as read...</div>;
  if (error) return <div className="toast toast-error" style={{ position: 'static' }}>{error}</div>;
  return (
    <div>
      <h1 className="page-title">All Notifications Marked as Read</h1>
      <div className="card" style={{ maxWidth: 500 }}>
        <p style={{ fontSize: '1.125rem', marginBottom: '1rem' }}>
          Successfully marked <strong>{count}</strong> notification{count !== 1 ? 's' : ''} as read.
        </p>
        <div className="actions">
          <button className="btn btn-primary" onClick={() => navigate('/notifications')}>
            Back to Notifications
          </button>
        </div>
      </div>
    </div>
  );
}
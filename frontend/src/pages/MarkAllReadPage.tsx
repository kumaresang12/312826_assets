import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { mark_all_notifications_read } from '../api-client';
export default function MarkAllReadPage() {
  const navigate = useNavigate();
  const [userId, setUserId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await mark_all_notifications_read({ user_id: userId });
      navigate('/notifications');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="page">
      <h1>Mark All Notifications Read</h1>
      {error && <div className="error">{error}</div>}
      <form onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="User ID"
          value={userId}
          onChange={e => setUserId(e.target.value)}
          required
        />
        <button type="submit" disabled={loading}>{loading ? 'Processing...' : 'Mark All Read'}</button>
      </form>
    </div>
  );
}
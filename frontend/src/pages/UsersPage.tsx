import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_user } from '../api-client';
import type { UserResponse } from '../types';
export default function UsersPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [user, setUser] = useState<UserResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_user(id);
        setUser(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  if (loading) return <div className="card"><p>Loading...</p></div>;
  if (error || !user) return <div className="card"><p style={{ color: 'var(--danger)' }}>{error || 'User not found'}</p></div>;
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
        <h1>User Details</h1>
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-field">
            <div className="detail-label">ID</div>
            <div className="detail-value">{user.id}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Email</div>
            <div className="detail-value">{user.email}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Status</div>
            <div className="detail-value"><span className={`pill pill-${user.status}`}>{user.status.replace('_', ' ')}</span></div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(user.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Verified At</div>
            <div className="detail-value">{user.verified_at ? new Date(user.verified_at).toLocaleString() : '-'}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
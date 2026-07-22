import { useState, useEffect } from 'react';
import { get_current_user } from '../api-client';
import type { UserResponse } from '../types';

export default function MePage() {
  const [user, setUser] = useState<UserResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const userData = await get_current_user();
        setUser(userData);
        setError(null);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };

    loadUser();
  }, []);

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card">
        <div className="form-error">Error: {error}</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="empty-state">
        <h3>No user data available</h3>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Profile</h1>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Account Information</h2>
        </div>
        <div style={{ display: 'grid', gap: '1rem' }}>
          <div>
            <label className="form-label">Email</label>
            <div style={{ padding: '0.75rem', background: 'var(--background-secondary)', borderRadius: '0.5rem' }}>
              {user.email}
            </div>
          </div>
          <div>
            <label className="form-label">User ID</label>
            <div style={{ padding: '0.75rem', background: 'var(--background-secondary)', borderRadius: '0.5rem', fontFamily: 'monospace', fontSize: '0.875rem' }}>
              {user.id}
            </div>
          </div>
          <div>
            <label className="form-label">Created At</label>
            <div style={{ padding: '0.75rem', background: 'var(--background-secondary)', borderRadius: '0.5rem' }}>
              {new Date(user.created_at).toLocaleString()}
            </div>
          </div>
          <div>
            <label className="form-label">Last Updated</label>
            <div style={{ padding: '0.75rem', background: 'var(--background-secondary)', borderRadius: '0.5rem' }}>
              {new Date(user.updated_at).toLocaleString()}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
import { useState, useEffect } from 'react';
import { get_current_user } from '../api-client';
import type { UserProfileResponse } from '../types';
export default function MePage() {
  const [user, setUser] = useState<UserProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_current_user();
        setUser(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="empty-state">{error}</div>;
  if (!user) return <div className="empty-state">User not found</div>;
  return (
    <div>
      <h1 className="page-title">My Profile</h1>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Name</div>
            <div className="detail-value">{user.first_name} {user.last_name}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Email</div>
            <div className="detail-value">{user.email}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Role</div>
            <div className="detail-value"><span className={`pill pill-${user.role}`}>{user.role}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value"><span className={`pill pill-${user.status}`}>{user.status}</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}
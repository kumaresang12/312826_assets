import { useState, useEffect } from 'react';
import { get_current_user } from '../api-client';
import type { UserResponse } from '../types';
export default function MePage() {
  const [user, setUser] = useState<UserResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try { const u = await get_current_user(); setUser(u); }
      catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, []);
  if (loading) return <div className="spinner" />;
  if (error) return <div className="card" style={{ color: 'var(--error)' }}>Error: {error}</div>;
  if (!user) return <div className="card">No user data</div>;
  return (
    <div>
      <h2 className="page-title" style={{ marginBottom: 24 }}>My Profile</h2>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Name</div><div className="detail-value">{user.name}</div></div>
          <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{user.email}</div></div>
          <div className="detail-item"><div className="detail-label">Role</div><div className="detail-value"><span className={`pill pill-${user.role}`}>{user.role}</span></div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill pill-${user.status}`}>{user.status}</span></div></div>
          <div className="detail-item"><div className="detail-label">Department</div><div className="detail-value">{user.department || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{user.phone || '-'}</div></div>
        </div>
      </div>
    </div>
  );
}
import { useState, useEffect } from 'react';
import { get_current_user } from '../api-client';
import type { UserResponse } from '../types';
export default function MePage() {
  const [user, setUser] = useState<UserResponse | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const load = async () => {
      try {
        const u = await get_current_user();
        setUser(u);
      } catch { /* handled */ }
      setLoading(false);
    };
    load();
  }, []);
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const getRolePill = (role: string) => {
    const colors: Record<string, string> = { Employee: 'pill-blue', Manager: 'pill-purple', Admin: 'pill-red' };
    return <span className={`pill ${colors[role] || 'pill-gray'}`}>{role}</span>;
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!user) return <div className="empty-state"><p>Failed to load profile</p></div>;
  return (
    <div>
      <div className="topbar"><h1 className="page-title">My Profile</h1></div>
      <div className="card">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
          <div>
            <div className="form-label">Full Name</div>
            <div style={{ fontSize: '1.125rem', fontWeight: 500 }}>{user.full_name}</div>
          </div>
          <div>
            <div className="form-label">Email</div>
            <div>{user.email}</div>
          </div>
          <div>
            <div className="form-label">Role</div>
            <div>{getRolePill(user.role)}</div>
          </div>
          <div>
            <div className="form-label">Manager</div>
            <div>{user.manager_name || '—'}</div>
          </div>
          <div>
            <div className="form-label">Status</div>
            <div><span className={`pill ${user.is_active ? 'pill-green' : 'pill-gray'}`}>{user.is_active ? 'Active' : 'Inactive'}</span></div>
          </div>
          <div>
            <div className="form-label">Member Since</div>
            <div>{formatDate(user.created_at)}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
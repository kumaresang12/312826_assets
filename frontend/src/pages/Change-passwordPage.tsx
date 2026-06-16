import React, { useState, useEffect } from 'react';
import { change_password, get_sessions, revoke_session, revoke_all_sessions } from '../api-client';
import type { ChangePasswordRequest, SessionResponse } from '../types';
export default function ChangePasswordPage() {
  const [form, setForm] = useState<ChangePasswordRequest>({ current_password: '', new_password: '' });
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [sessions, setSessions] = useState<SessionResponse[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [revokingAll, setRevokingAll] = useState(false);
  useEffect(() => {
    loadSessions();
  }, []);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const loadSessions = async () => {
    try {
      const data = await get_sessions();
      setSessions(data.items);
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    } finally {
      setSessionsLoading(false);
    }
  };
  const getPasswordStrength = (pwd: string): string => {
    if (pwd.length < 8) return 'weak';
    const hasUpper = /[A-Z]/.test(pwd);
    const hasLower = /[a-z]/.test(pwd);
    const hasNumber = /[0-9]/.test(pwd);
    const hasSpecial = /[^A-Za-z0-9]/.test(pwd);
    const score = [hasUpper, hasLower, hasNumber, hasSpecial].filter(Boolean).length;
    if (score <= 1) return 'weak';
    if (score === 2) return 'fair';
    if (score === 3) return 'good';
    return 'strong';
  };
  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!form.current_password) newErrors.current_password = 'Current password is required';
    if (!form.new_password) newErrors.new_password = 'New password is required';
    else if (form.new_password.length < 8) newErrors.new_password = 'Password must be at least 8 characters';
    if (form.new_password !== confirmPassword) newErrors.confirmPassword = 'Passwords do not match';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await change_password(form);
      setToast({ type: 'success', message: 'Password changed successfully' });
      setForm({ current_password: '', new_password: '' });
      setConfirmPassword('');
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    } finally {
      setLoading(false);
    }
  };
  const handleRevokeSession = async (id: string) => {
    if (!window.confirm('Are you sure you want to revoke this session?')) return;
    setRevokingId(id);
    try {
      await revoke_session(id);
      setSessions(sessions.filter((s) => s.id !== id));
      setToast({ type: 'success', message: 'Session revoked' });
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    } finally {
      setRevokingId(null);
    }
  };
  const handleRevokeAll = async () => {
    if (!window.confirm('Are you sure you want to revoke all other sessions?')) return;
    setRevokingAll(true);
    try {
      await revoke_all_sessions();
      await loadSessions();
      setToast({ type: 'success', message: 'All other sessions revoked' });
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    } finally {
      setRevokingAll(false);
    }
  };
  const strength = getPasswordStrength(form.new_password);
  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString();
  };
  return (
    <div>
      {toast && (
        <div className="toast-container">
          <div className={`toast ${toast.type}`}>{toast.message}</div>
        </div>
      )}
      <div className="page-header">
        <div>
          <h1 className="page-title">Security Settings</h1>
          <p className="page-subtitle">Manage your password and active sessions</p>
        </div>
      </div>
      <div style={{ display: 'grid', gap: 24 }}>
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Change Password</h2>
          </div>
          <div className="card-body">
            <form onSubmit={handleSubmit} style={{ maxWidth: 400 }}>
              <div className="form-group">
                <label className="form-label">Current Password</label>
                <input
                  type="password"
                  className={`form-input ${errors.current_password ? 'error' : ''}`}
                  value={form.current_password}
                  onChange={(e) => setForm({ ...form, current_password: e.target.value })}
                />
                {errors.current_password && <span className="form-error">{errors.current_password}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">New Password</label>
                <input
                  type="password"
                  className={`form-input ${errors.new_password ? 'error' : ''}`}
                  value={form.new_password}
                  onChange={(e) => setForm({ ...form, new_password: e.target.value })}
                />
                {form.new_password && (
                  <div className="password-strength">
                    <div className="password-strength-bar">
                      <div className={`password-strength-fill ${strength}`} />
                    </div>
                    <span className="password-strength-text">Password strength: {strength}</span>
                  </div>
                )}
                {errors.new_password && <span className="form-error">{errors.new_password}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Confirm New Password</label>
                <input
                  type="password"
                  className={`form-input ${errors.confirmPassword ? 'error' : ''}`}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
                {errors.confirmPassword && <span className="form-error">{errors.confirmPassword}</span>}
              </div>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Changing...' : 'Change Password'}
              </button>
            </form>
          </div>
        </div>
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Active Sessions</h2>
            <button className="btn btn-secondary btn-sm" onClick={handleRevokeAll} disabled={revokingAll}>
              {revokingAll ? 'Revoking...' : 'Revoke All Others'}
            </button>
          </div>
          {sessionsLoading ? (
            <div className="card-body">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="loading-skeleton skeleton-row" />
              ))}
            </div>
          ) : sessions.length === 0 ? (
            <div className="empty-state">
              <p>No active sessions</p>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Device</th>
                  <th>IP Address</th>
                  <th>Location</th>
                  <th>Last Active</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {sessions.map((session) => (
                  <tr key={session.id}>
                    <td>{session.device_info}</td>
                    <td>{session.ip_address}</td>
                    <td>{session.location || '—'}</td>
                    <td>{formatDate(session.last_active_at)}</td>
                    <td>
                      {session.is_current && <span className="current-badge">Current</span>}
                    </td>
                    <td>
                      {!session.is_current && (
                        <button
                          className="action-btn danger"
                          onClick={() => handleRevokeSession(session.id)}
                          disabled={revokingId === session.id}
                          title="Revoke session"
                        >
                          {revokingId === session.id ? (
                            <span>...</span>
                          ) : (
                            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          )}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
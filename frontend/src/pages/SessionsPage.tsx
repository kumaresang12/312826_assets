import React, { useState, useEffect } from 'react';
import { get_sessions, revoke_session, revoke_all_sessions } from '../api-client';
import type { SessionResponse } from '../types';
export default function SessionsPage() {
  const [sessions, setSessions] = useState<SessionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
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
      setLoading(false);
    }
  };
  const handleRevoke = async (id: string) => {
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
          <h1 className="page-title">Active Sessions</h1>
          <p className="page-subtitle">{sessions.length} active sessions</p>
        </div>
        <button className="btn btn-secondary" onClick={handleRevokeAll} disabled={revokingAll}>
          {revokingAll ? 'Revoking...' : 'Revoke All Others'}
        </button>
      </div>
      <div className="card">
        {loading ? (
          <div className="card-body">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="loading-skeleton skeleton-row" />
            ))}
          </div>
        ) : sessions.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <svg width="40" height="40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
            <h3 className="empty-state-title">No Active Sessions</h3>
            <p className="empty-state-text">You don't have any active sessions</p>
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Device</th>
                <th>IP Address</th>
                <th>Location</th>
                <th>Last Active</th>
                <th>Expires</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((session) => (
                <tr key={session.id}>
                  <td style={{ fontWeight: 500 }}>{session.device_info}</td>
                  <td>{session.ip_address}</td>
                  <td>{session.location || '—'}</td>
                  <td>{formatDate(session.last_active_at)}</td>
                  <td>{session.expires_at ? formatDate(session.expires_at) : '—'}</td>
                  <td>
                    {session.is_current && <span className="current-badge">Current</span>}
                  </td>
                  <td>
                    {!session.is_current && (
                      <button
                        className="action-btn danger"
                        onClick={() => handleRevoke(session.id)}
                        disabled={revokingId === session.id}
                        title="Revoke session"
                      >
                        {revokingId === session.id ? '...' : (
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
  );
}
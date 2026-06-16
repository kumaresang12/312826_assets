import { useState, useEffect, useCallback } from 'react';
import { get_sessions, revoke_session } from '../api-client';
import { SessionResponse } from '../types';
export default function SessionsPage() {
  const [sessions, setSessions] = useState<SessionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [revoking, setRevoking] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const showToast = (type: string, message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };
  const loadSessions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await get_sessions();
      setSessions(res.items || []);
    } catch (err) {
      showToast('error', (err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    loadSessions();
  }, [loadSessions]);
  const handleRevoke = async (sessionId: string, isCurrent: boolean) => {
    if (isCurrent) {
      if (!window.confirm('Revoking the current session will log you out. Continue?')) return;
    } else {
      if (!window.confirm('Are you sure you want to revoke this session?')) return;
    }
    setRevoking(sessionId);
    try {
      await revoke_session(sessionId);
      loadSessions();
      showToast('success', 'Session revoked successfully');
    } catch (err) {
      showToast('error', (err as Error).message);
    } finally {
      setRevoking(null);
    }
  };
  const handleRevokeAllOthers = async () => {
    const otherSessions = sessions.filter((s) => !s.is_current);
    if (otherSessions.length === 0) {
      showToast('info', 'No other sessions to revoke');
      return;
    }
    if (!window.confirm(`Revoke all ${otherSessions.length} other sessions?`)) return;
    for (const session of otherSessions) {
      if (session.id) {
        try {
          await revoke_session(session.id);
        } catch {
        }
      }
    }
    loadSessions();
    showToast('success', 'All other sessions revoked');
  };
  const formatDate = (date?: string) => {
    if (!date) return 'Unknown';
    return new Date(date).toLocaleString();
  };
  const getDeviceIcon = (userAgent?: string | null) => {
    if (!userAgent) return '🖥️';
    const ua = userAgent.toLowerCase();
    if (ua.includes('mobile') || ua.includes('android') || ua.includes('iphone')) return '📱';
    if (ua.includes('tablet') || ua.includes('ipad')) return '📱';
    return '🖥️';
  };
  if (loading) {
    return (
      <div className="loading-spinner">
        <div className="spinner" />
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Active Sessions</h1>
          <p className="page-subtitle">Manage your logged-in devices</p>
        </div>
        {sessions.filter((s) => !s.is_current).length > 0 && (
          <button className="btn btn-danger" onClick={handleRevokeAllOthers}>
            Revoke All Other Sessions
          </button>
        )}
      </div>
      {toast && (
        <div className="toast-container">
          <div className={`toast toast-${toast.type}`}>{toast.message}</div>
        </div>
      )}
      {sessions.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">🖥️</div>
            <div className="empty-state-title">No active sessions</div>
            <div className="empty-state-text">This shouldn't happen. Try refreshing.</div>
          </div>
        </div>
      ) : (
        <div>
          {sessions.map((session) => (
            <div key={session.id} className="session-card">
              <div className="session-info">
                <div className="session-icon">{getDeviceIcon(session.user_agent)}</div>
                <div className="session-details">
                  <h4>
                    {session.device_info || 'Unknown Device'}
                    {session.is_current && <span className="pill pill-success" style={{ marginLeft: 8 }}>Current</span>}
                  </h4>
                  <p>
                    {session.ip_address || 'Unknown IP'} • Last active: {formatDate(session.last_activity_at)}
                  </p>
                  {session.user_agent && (
                    <p style={{ fontSize: 11, opacity: 0.7, marginTop: 4 }}>
                      {session.user_agent.slice(0, 80)}{session.user_agent.length > 80 ? '...' : ''}
                    </p>
                  )}
                </div>
              </div>
              <button
                className="btn btn-danger btn-sm"
                onClick={() => handleRevoke(session.id || '', session.is_current || false)}
                disabled={revoking === session.id}
              >
                {revoking === session.id ? 'Revoking...' : 'Revoke'}
              </button>
            </div>
          ))}
        </div>
      )}
      <div className="card" style={{ marginTop: 24 }}>
        <div className="card-header">
          <h3 className="card-title">Session Info</h3>
        </div>
        <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
          Sessions are created when you log in from a device. Revoking a session will log out that device.
          If you notice any suspicious activity, revoke the session immediately and change your password.
        </p>
      </div>
    </div>
  );
}
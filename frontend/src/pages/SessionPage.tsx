import { useState, useEffect } from 'react';
import { get_session } from '../api-client';
import type { SessionResponse } from '../types';

export default function SessionPage() {
  const [session, setSession] = useState<SessionResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadSession = async () => {
      try {
        const data = await get_session();
        setSession(data);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadSession();
  }, []);

  if (loading) {
    return <div className="spinner"></div>;
  }

  if (error) {
    return <div className="alert alert-error">{error}</div>;
  }

  return (
    <div className="profile-card">
      <h2>Session Info</h2>
      <div className="summary-grid">
        <div className="summary-item">
          <span className="label">Authenticated</span>
          <span className="value">{session?.authenticated ? 'Yes' : 'No'}</span>
        </div>
        {session?.expires_at && (
          <div className="summary-item">
            <span className="label">Expires At</span>
            <span className="value">{new Date(session.expires_at).toLocaleString()}</span>
          </div>
        )}
        {session?.student && (
          <>
            <div className="summary-item">
              <span className="label">User</span>
              <span className="value">{session.student.first_name} {session.student.last_name}</span>
            </div>
            <div className="summary-item">
              <span className="label">Email</span>
              <span className="value">{session.student.email}</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
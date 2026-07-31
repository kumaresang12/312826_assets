import { useEffect, useState } from 'react';
import { get_admin_session } from '../api-client';
import type { AdminSessionResponse } from '../types';
export default function SessionPage() {
  const [session, setSession] = useState<AdminSessionResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const checkSession = async () => {
      try {
        const data = await get_admin_session();
        setSession(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    checkSession();
  }, []);
  if (loading) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }}>
        <span className="loading-spinner"></span>
      </div>
    );
  }
  if (error) {
    return (
      <div className="card" style={{ maxWidth: '400px', margin: '2rem auto' }}>
        <div className="error-message">{error}</div>
      </div>
    );
  }
  return (
    <div className="card" style={{ maxWidth: '400px', margin: '2rem auto' }}>
      <h2 className="card-title">Session Status</h2>
      <div style={{ marginTop: '1rem' }}>
        <p><strong>Authenticated:</strong> {session?.authenticated ? 'Yes' : 'No'}</p>
        {session?.expires_at && (
          <p><strong>Expires:</strong> {new Date(session.expires_at).toLocaleString()}</p>
        )}
      </div>
    </div>
  );
}
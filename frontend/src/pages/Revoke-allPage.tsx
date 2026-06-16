import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { revoke_all_sessions } from '../api-client';
export default function RevokeAllPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const doRevokeAll = async () => {
      try {
        await revoke_all_sessions();
        setSuccess(true);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };
    doRevokeAll();
  }, []);
  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Revoking Sessions</h1>
        </div>
        <div className="card">
          <div className="card-body" style={{ textAlign: 'center', padding: 60 }}>
            <div className="loading-skeleton" style={{ width: 48, height: 48, borderRadius: '50%', margin: '0 auto' }} />
            <p style={{ marginTop: 16, color: 'var(--text-secondary)' }}>Please wait...</p>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Session Management</h1>
      </div>
      <div className="card">
        <div className="card-body" style={{ textAlign: 'center', padding: 60 }}>
          {success ? (
            <>
              <div style={{ width: 64, height: 64, background: 'var(--success-bg)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
                <svg width="32" height="32" fill="none" stroke="var(--success)" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h3 style={{ marginBottom: 8 }}>All Sessions Revoked</h3>
              <p style={{ color: 'var(--text-secondary)', marginBottom: 20 }}>All other sessions have been successfully revoked.</p>
              <button className="btn btn-primary" onClick={() => navigate('/sessions')}>View Sessions</button>
            </>
          ) : (
            <>
              <div style={{ width: 64, height: 64, background: 'var(--error-bg)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
                <svg width="32" height="32" fill="none" stroke="var(--error)" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </div>
              <h3 style={{ marginBottom: 8 }}>Failed to Revoke Sessions</h3>
              <p style={{ color: 'var(--error)', marginBottom: 20 }}>{error}</p>
              <button className="btn btn-primary" onClick={() => navigate('/sessions')}>Back to Sessions</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
import { useState } from 'react';
import { check_profile_exists } from '../api-client';

export default function ExistsPage() {
  const [email, setEmail] = useState('');
  const [result, setResult] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCheck = async () => {
    if (!email) {
      setError('Email is required');
      return;
    }
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await check_profile_exists(email);
      setResult(res.exists);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="profile-card">
      <h2>Check Profile Exists</h2>
      <div className="form-group">
        <label className="form-label">Email Address</label>
        <input
          type="email"
          className="form-input"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter email to check"
        />
      </div>
      <button className="btn btn-primary" onClick={handleCheck} disabled={loading}>
        {loading ? 'Checking...' : 'Check'}
      </button>
      {error && <div className="alert alert-error" style={{ marginTop: '1rem' }}>{error}</div>}
      {result !== null && (
        <div className={`alert ${result ? 'alert-success' : 'alert-info'}`} style={{ marginTop: '1rem' }}>
          {result ? 'Profile exists for this email.' : 'No profile found for this email.'}
        </div>
      )}
    </div>
  );
}
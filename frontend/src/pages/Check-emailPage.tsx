import { useState } from 'react';
import { check_email_availability } from '../api-client';

export default function CheckEmailPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ available: boolean; message: string } | null>(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setResult(null);

    try {
      const response = await check_email_availability({ email });
      setResult(response);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1>Check Email Availability</h1>
        <p>Verify if an email address is available for registration</p>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="Enter email to check"
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Checking...' : 'Check Availability'}
          </button>
        </form>

        {error && (
          <div className="form-error" style={{ marginTop: '1rem' }}>
            {error}
          </div>
        )}

        {result && (
          <div style={{ marginTop: '1.5rem', padding: '1rem', backgroundColor: result.available ? 'var(--success-bg)' : '#fee2e2', borderRadius: 'var(--border-radius)' }}>
            <h3 style={{ color: result.available ? 'var(--success-color)' : 'var(--error-color)', margin: '0 0 0.5rem 0' }}>
              {result.available ? '✓ Available' : '✗ Not Available'}
            </h3>
            <p style={{ margin: 0 }}>{result.message}</p>
          </div>
        )}
      </div>
    </div>
  );
}
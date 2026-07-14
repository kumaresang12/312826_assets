import { useState, useEffect } from 'react';
import { health_check } from '../api-client';

export default function ReadPage() {
  const [health, setHealth] = useState<{ status: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    checkHealth();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const checkHealth = async () => {
    setLoading(true);
    try {
      const response = await health_check();
      setHealth(response);
    } catch (error) {
      setToast((error as Error).message);
    }
    setLoading(false);
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">System Status</h1>
        <button className="btn btn-primary" onClick={checkHealth} disabled={loading}>
          {loading ? 'Checking...' : 'Check Health'}
        </button>
      </div>

      {health && (
        <div className="card">
          <h3 className="card-title">API Health Check</h3>
          <div className="card-meta">
            Status: <span className={`pill pill-${health.status === 'healthy' ? 'active' : 'danger'}`}>
              {health.status}
            </span>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}
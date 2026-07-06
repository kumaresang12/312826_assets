import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { refresh_token } from '../api-client';
import type { RefreshTokenRequest } from '../types';

export default function RefreshPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState<RefreshTokenRequest>({
    refresh_token: ''
  });
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await refresh_token(form);
      localStorage.setItem('auth_token', response.access_token);
      localStorage.setItem('refresh_token', response.refresh_token);
      localStorage.setItem('student_id', response.student.id);
      setToast('Token refreshed successfully!');
      navigate('/dashboard');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleAutoRefresh = async () => {
    const storedRefreshToken = localStorage.getItem('refresh_token');
    if (!storedRefreshToken) {
      setToast('No refresh token found');
      return;
    }

    setLoading(true);
    try {
      const response = await refresh_token({ refresh_token: storedRefreshToken });
      localStorage.setItem('auth_token', response.access_token);
      localStorage.setItem('refresh_token', response.refresh_token);
      localStorage.setItem('student_id', response.student.id);
      setToast('Token refreshed successfully!');
      navigate('/dashboard');
    } catch (error) {
      setToast((error as Error).message);
      localStorage.removeItem('auth_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('student_id');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="register-page">
      <div className="register-container">
        <div className="register-header">
          <h1 className="register-title">Refresh Token</h1>
          <p className="register-subtitle">Refresh your authentication token</p>
        </div>

        <div className="card">
          <div className="card-content">
            <div className="flex flex-col gap-4">
              <button 
                className="btn btn-primary"
                onClick={handleAutoRefresh}
                disabled={loading}
              >
                {loading ? 'Refreshing...' : 'Use Stored Token'}
              </button>

              <div className="text-center">
                <span className="text-sm text-secondary">or manually enter token</span>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label className="form-label">Refresh Token</label>
                  <textarea
                    className="form-textarea"
                    value={form.refresh_token}
                    onChange={(e) => setForm(prev => ({ ...prev, refresh_token: e.target.value }))}
                    placeholder="Enter your refresh token..."
                    rows={4}
                    required
                  />
                </div>

                <button 
                  type="submit" 
                  className="btn btn-secondary" 
                  style={{ width: '100%' }}
                  disabled={loading}
                >
                  {loading ? 'Refreshing...' : 'Refresh Token'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'toast-success' : 'toast-error'}`}>
          {toast}
          <button className="modal-close" onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}
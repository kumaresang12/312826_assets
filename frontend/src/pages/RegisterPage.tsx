import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { register_user } from '../api-client'
import type { UserRegistrationRequest } from '../types'

export function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState<UserRegistrationRequest>({
    email: '',
    password: '',
    first_name: '',
    last_name: '',
    phone: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    
    try {
      await register_user(form);
      navigate('/login');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="card login-card">
        <div className="login-header">
          <h1 className="login-title">Create Account</h1>
          <p className="login-subtitle">Join our loan portal today</p>
        </div>
        
        <form onSubmit={handleSubmit}>
          {error && (
            <div className="toast error" style={{ position: 'static', margin: '0 0 1rem 0' }}>
              {error}
            </div>
          )}
          
          <div className="grid grid-cols-2">
            <div className="form-group">
              <label className="label" htmlFor="first_name">First Name</label>
              <input
                type="text"
                id="first_name"
                className="input"
                value={form.first_name}
                onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                required
              />
            </div>
            
            <div className="form-group">
              <label className="label" htmlFor="last_name">Last Name</label>
              <input
                type="text"
                id="last_name"
                className="input"
                value={form.last_name}
                onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                required
              />
            </div>
          </div>
          
          <div className="form-group">
            <label className="label" htmlFor="email">Email</label>
            <input
              type="email"
              id="email"
              className="input"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </div>
          
          <div className="form-group">
            <label className="label" htmlFor="phone">Phone</label>
            <input
              type="tel"
              id="phone"
              className="input"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              required
            />
          </div>
          
          <div className="form-group">
            <label className="label" htmlFor="date_of_birth">Date of Birth (Optional)</label>
            <input
              type="date"
              id="date_of_birth"
              className="input"
              value={form.date_of_birth || ''}
              onChange={(e) => setForm({ ...form, date_of_birth: e.target.value || undefined })}
            />
          </div>
          
          <div className="form-group">
            <label className="label" htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              className="input"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
              minLength={8}
            />
          </div>
          
          <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%' }}>
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>
        
        <div className="form-footer">
          Already have an account? <a href="/login">Sign in</a>
        </div>
      </div>
    </div>
  );
}
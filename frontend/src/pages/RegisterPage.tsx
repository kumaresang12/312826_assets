import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { register_user, check_email_availability } from '../api-client';
import type { CreateUserRequest } from '../types';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState<CreateUserRequest & { confirm_password: string }>({
    first_name: '',
    last_name: '',
    email: '',
    date_of_birth: '',
    password: '',
    confirm_password: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [emailStatus, setEmailStatus] = useState<string>('');
  const [checkingEmail, setCheckingEmail] = useState(false);

  const handleEmailBlur = async () => {
    if (!form.email) return;
    setCheckingEmail(true);
    try {
      const result = await check_email_availability({ email: form.email });
      setEmailStatus(result.available ? 'Email available' : 'Email already registered');
    } catch (err) {
      setEmailStatus('Error checking email');
    } finally {
      setCheckingEmail(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password !== form.confirm_password) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const { confirm_password, ...userData } = form;
      const user = await register_user(userData);
      navigate(`/register/address?userId=${user.id}`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1>User Registration</h1>
        <p>Create your account to get started</p>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>
              First Name <span className="required">*</span>
            </label>
            <input
              type="text"
              value={form.first_name}
              onChange={(e) => setForm({ ...form, first_name: e.target.value })}
              required
              maxLength={50}
            />
          </div>

          <div className="form-group">
            <label>
              Last Name <span className="required">*</span>
            </label>
            <input
              type="text"
              value={form.last_name}
              onChange={(e) => setForm({ ...form, last_name: e.target.value })}
              required
              maxLength={50}
            />
          </div>

          <div className="form-group">
            <label>
              Email <span className="required">*</span>
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              onBlur={handleEmailBlur}
              required
              maxLength={255}
            />
            {checkingEmail && <div className="form-success">Checking...</div>}
            {emailStatus && !checkingEmail && (
              <div className={emailStatus.includes('available') ? 'form-success' : 'form-error'}>
                {emailStatus}
              </div>
            )}
          </div>

          <div className="form-group">
            <label>
              Date of Birth <span className="required">*</span>
            </label>
            <input
              type="date"
              value={form.date_of_birth}
              onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
              required
            />
          </div>

          <div className="form-group">
            <label>
              Password <span className="required">*</span>
            </label>
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
              minLength={8}
              maxLength={100}
            />
          </div>

          <div className="form-group">
            <label>
              Confirm Password <span className="required">*</span>
            </label>
            <input
              type="password"
              value={form.confirm_password}
              onChange={(e) => setForm({ ...form, confirm_password: e.target.value })}
              required
            />
          </div>

          {error && <div className="form-error">{error}</div>}

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  );
}
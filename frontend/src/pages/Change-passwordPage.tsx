import { useState } from 'react'
import { change_password } from '../api-client'

interface PasswordForm {
  current_password: string;
  new_password: string;
  confirm_password: string;
}

function ChangePasswordPage() {
  const [form, setForm] = useState<PasswordForm>({
    current_password: '',
    new_password: '',
    confirm_password: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (form.new_password !== form.confirm_password) {
      setError('New passwords do not match');
      return;
    }

    if (form.new_password.length < 8) {
      setError('New password must be at least 8 characters long');
      return;
    }

    setSubmitting(true);
    setError(null);
    
    try {
      await change_password({
        current_password: form.current_password,
        new_password: form.new_password
      });
      setSuccess(true);
      setForm({
        current_password: '',
        new_password: '',
        confirm_password: ''
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Security Settings</h1>
        <p className="page-subtitle">Change your account password</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Change Password</h2>
        </div>
        <div className="card-body">
          {success && (
            <div style={{ background: 'var(--success)', color: 'white', padding: '12px', borderRadius: 'var(--radius)', marginBottom: '24px' }}>
              Password changed successfully! Please use your new password for future logins.
            </div>
          )}

          {error && (
            <div style={{ background: 'var(--error)', color: 'white', padding: '12px', borderRadius: 'var(--radius)', marginBottom: '24px' }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Current Password <span className="required">*</span></label>
              <input 
                type="password"
                className="form-input" 
                value={form.current_password} 
                onChange={(e) => setForm(prev => ({ ...prev, current_password: e.target.value }))}
                required
                minLength={8}
              />
            </div>

            <div className="form-group">
              <label className="form-label">New Password <span className="required">*</span></label>
              <input 
                type="password"
                className="form-input" 
                value={form.new_password} 
                onChange={(e) => setForm(prev => ({ ...prev, new_password: e.target.value }))}
                required
                minLength={8}
                maxLength={128}
              />
              <small style={{ color: 'var(--text-muted)', display: 'block', marginTop: '4px' }}>
                Password must be at least 8 characters long
              </small>
            </div>

            <div className="form-group">
              <label className="form-label">Confirm New Password <span className="required">*</span></label>
              <input 
                type="password"
                className="form-input" 
                value={form.confirm_password} 
                onChange={(e) => setForm(prev => ({ ...prev, confirm_password: e.target.value }))}
                required
                minLength={8}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '24px' }}>
              <button 
                type="submit" 
                className="btn btn-success" 
                disabled={submitting || !form.current_password || !form.new_password || !form.confirm_password}
              >
                {submitting ? 'Changing Password...' : 'Change Password'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default ChangePasswordPage;
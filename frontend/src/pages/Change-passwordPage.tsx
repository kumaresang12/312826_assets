import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { change_password } from '../api-client';
export default function ChangePasswordPage() {
  const navigate = useNavigate();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const validate = () => {
    const errs: Record<string, string> = {};
    if (!currentPassword) errs.currentPassword = 'Current password is required';
    if (!newPassword) errs.newPassword = 'New password is required';
    else if (newPassword.length < 8) errs.newPassword = 'Password must be at least 8 characters';
    if (newPassword !== confirmPassword) errs.confirmPassword = 'Passwords do not match';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await change_password({ current_password: currentPassword, new_password: newPassword });
      setToast({ type: 'success', message: 'Password changed successfully!' });
      setTimeout(() => navigate('/profile'), 1500);
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message || 'Failed to change password' });
    } finally {
      setLoading(false);
    }
  };
  return (
    <div>
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
      <button className="back-btn" onClick={() => navigate(-1)}>← Back</button>
      <div className="page-header">
        <div>
          <h1 className="page-title">Change Password</h1>
          <p className="page-subtitle">Update your account password</p>
        </div>
      </div>
      <div className="card" style={{ maxWidth: '500px' }}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Current Password<span className="required">*</span></label>
            <input
              type="password"
              className={`form-input ${errors.currentPassword ? 'error' : ''}`}
              value={currentPassword}
              onChange={e => setCurrentPassword(e.target.value)}
            />
            {errors.currentPassword && <div className="form-error">{errors.currentPassword}</div>}
          </div>
          <div className="form-group">
            <label className="form-label">New Password<span className="required">*</span></label>
            <input
              type="password"
              className={`form-input ${errors.newPassword ? 'error' : ''}`}
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
            />
            {errors.newPassword && <div className="form-error">{errors.newPassword}</div>}
          </div>
          <div className="form-group">
            <label className="form-label">Confirm New Password<span className="required">*</span></label>
            <input
              type="password"
              className={`form-input ${errors.confirmPassword ? 'error' : ''}`}
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
            />
            {errors.confirmPassword && <div className="form-error">{errors.confirmPassword}</div>}
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Changing...' : 'Change Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
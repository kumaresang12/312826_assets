import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { useNotifications } from '../../contexts/NotificationContext';
import { authApi } from '../../api-client';
import type { ApiError } from '../../types';

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { showError, showSuccess } = useNotifications();
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  
  const email = (location.state as { email?: string })?.email || '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp || otp.length !== 6) {
      showError('Invalid code', 'Please enter a 6-digit code');
      return;
    }
    if (newPassword.length < 8) {
      showError('Invalid password', 'Password must be at least 8 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      showError('Passwords do not match', 'Please confirm your password');
      return;
    }

    setLoading(true);
    try {
      await authApi.resetPassword({ email, otp, new_password: newPassword });
      showSuccess('Password reset', 'You can now sign in with your new password');
      navigate('/login');
    } catch (err) {
      const error = err as ApiError;
      showError('Reset failed', error.detail || 'Please try again');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <form className="auth-form" onSubmit={handleSubmit}>
        <Input
          label="Reset Code"
          value={otp}
          onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
          placeholder="Enter 6-digit code"
          maxLength={6}
        />
        <Input
          label="New Password"
          type="password"
          value={newPassword}
          onChange={e => setNewPassword(e.target.value)}
          placeholder="Minimum 8 characters"
        />
        <Input
          label="Confirm New Password"
          type="password"
          value={confirmPassword}
          onChange={e => setConfirmPassword(e.target.value)}
          placeholder="Confirm your password"
        />
        <Button type="submit" fullWidth loading={loading}>
          Reset Password
        </Button>
      </form>
      <div className="auth-footer">
        <Link to="/login">Back to Sign In</Link>
      </div>
    </AuthLayout>
  );
}

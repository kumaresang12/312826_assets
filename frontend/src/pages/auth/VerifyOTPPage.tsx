import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { useNotifications } from '../../contexts/NotificationContext';
import { authApi } from '../../api-client';
import type { ApiError } from '../../types';

export function VerifyOTPPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { showError, showSuccess } = useNotifications();
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  
  const email = (location.state as { email?: string })?.email || '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp || otp.length !== 6) {
      showError('Invalid OTP', 'Please enter a 6-digit code');
      return;
    }

    setLoading(true);
    try {
      await authApi.verifyOtp({ email, otp });
      showSuccess('Email verified', 'You can now sign in');
      navigate('/login');
    } catch (err) {
      const error = err as ApiError;
      showError('Verification failed', error.detail || 'Invalid or expired OTP');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div className="text-center mb-4">
        <p>We've sent a verification code to</p>
        <strong>{email || 'your email'}</strong>
      </div>
      <form className="auth-form" onSubmit={handleSubmit}>
        <Input
          label="Verification Code"
          value={otp}
          onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
          placeholder="Enter 6-digit code"
          maxLength={6}
        />
        <Button type="submit" fullWidth loading={loading}>
          Verify Email
        </Button>
      </form>
      <div className="auth-footer">
        <Link to="/login">Back to Sign In</Link>
      </div>
    </AuthLayout>
  );
}

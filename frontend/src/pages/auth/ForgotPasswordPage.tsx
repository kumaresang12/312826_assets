import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { useNotifications } from '../../contexts/NotificationContext';
import { authApi } from '../../api-client';
import type { ApiError } from '../../types';

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const { showError, showSuccess } = useNotifications();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      showError('Email required', 'Please enter your email address');
      return;
    }

    setLoading(true);
    try {
      await authApi.forgotPassword({ email });
      showSuccess('Reset code sent', 'Check your email for the reset code');
      navigate('/reset-password', { state: { email } });
    } catch (err) {
      const error = err as ApiError;
      showError('Request failed', error.detail || 'Please try again');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div className="text-center mb-4">
        <p>Enter your email address and we'll send you a code to reset your password.</p>
      </div>
      <form className="auth-form" onSubmit={handleSubmit}>
        <Input
          label="Email"
          type="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          placeholder="Enter your email"
        />
        <Button type="submit" fullWidth loading={loading}>
          Send Reset Code
        </Button>
      </form>
      <div className="auth-footer">
        <Link to="/login">Back to Sign In</Link>
      </div>
    </AuthLayout>
  );
}

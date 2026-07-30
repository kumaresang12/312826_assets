import { useState } from 'react';
import { ClipboardList, Mail, Lock, ChevronDown, Loader2 } from 'lucide-react';
import type { User, UserRole } from '../types';
import { login } from '../api-client';

interface LoginProps {
  onLogin: (user: User) => void;
}

interface FormData {
  email: string;
  password: string;
  role: UserRole;
}

interface FormErrors {
  email?: string;
  password?: string;
  role?: string;
  general?: string;
}

export default function Login({ onLogin }: LoginProps) {
  const [formData, setFormData] = useState<FormData>({
    email: '',
    password: '',
    role: 'employee',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [isLoading, setIsLoading] = useState(false);

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    // Email validation
    if (!formData.email) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    // Password validation
    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    // Role validation
    if (!formData.role) {
      newErrors.role = 'Please select a role';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    setIsLoading(true);
    setErrors({});

    try {
      const response = await login(formData);
      onLogin(response.user);
    } catch (error) {
      setErrors({ general: 'Invalid credentials. Please try again.' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (field: keyof FormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-header">
          <div className="login-logo">
            <ClipboardList size={32} />
          </div>
          <h1 className="login-title">Service Request Tracker</h1>
          <p className="login-subtitle">Sign in to your account</p>
        </div>

        {errors.general && (
          <div className="login-error">{errors.general}</div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="email" className="form-label required">
              Email Address
            </label>
            <div style={{ position: 'relative' }}>
              <Mail 
                size={18} 
                style={{ 
                  position: 'absolute', 
                  left: '12px', 
                  top: '50%', 
                  transform: 'translateY(-50%)',
                  color: 'var(--color-gray-400)'
                }} 
              />
              <input
                type="email"
                id="email"
                className={`form-input ${errors.email ? 'error' : ''}`}
                style={{ paddingLeft: '40px' }}
                placeholder="Enter your email"
                value={formData.email}
                onChange={(e) => handleChange('email', e.target.value)}
                disabled={isLoading}
              />
            </div>
            {errors.email && <div className="form-error">{errors.email}</div>}
          </div>

          <div className="form-group">
            <label htmlFor="password" className="form-label required">
              Password
            </label>
            <div style={{ position: 'relative' }}>
              <Lock 
                size={18} 
                style={{ 
                  position: 'absolute', 
                  left: '12px', 
                  top: '50%', 
                  transform: 'translateY(-50%)',
                  color: 'var(--color-gray-400)'
                }} 
              />
              <input
                type="password"
                id="password"
                className={`form-input ${errors.password ? 'error' : ''}`}
                style={{ paddingLeft: '40px' }}
                placeholder="Enter your password"
                value={formData.password}
                onChange={(e) => handleChange('password', e.target.value)}
                disabled={isLoading}
              />
            </div>
            {errors.password && <div className="form-error">{errors.password}</div>}
          </div>

          <div className="form-group">
            <label htmlFor="role" className="form-label required">
              Select Role
            </label>
            <div style={{ position: 'relative' }}>
              <select
                id="role"
                className={`form-select ${errors.role ? 'error' : ''}`}
                value={formData.role}
                onChange={(e) => handleChange('role', e.target.value as UserRole)}
                disabled={isLoading}
              >
                <option value="employee">Employee</option>
                <option value="agent">Agent</option>
                <option value="admin">Admin</option>
              </select>
              <ChevronDown 
                size={18} 
                style={{ 
                  position: 'absolute', 
                  right: '12px', 
                  top: '50%', 
                  transform: 'translateY(-50%)',
                  color: 'var(--color-gray-400)',
                  pointerEvents: 'none'
                }} 
              />
            </div>
            {errors.role && <div className="form-error">{errors.role}</div>}
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg"
            style={{ width: '100%', marginTop: 'var(--space-4)' }}
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 size={18} className="spinner" />
                Signing in...
              </>
            ) : (
              'Sign In'
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { send_phone_otp } from '../api-client';
import type { PhoneOTPRequest, Method } from '../types';
import { METHOD_OPTIONS } from '../types';

export default function SendOtpPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState<PhoneOTPRequest>({
    phone_number: '',
    method: 'sms'
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [otpResponse, setOtpResponse] = useState<{ expires_in: number; attempts_remaining: number } | null>(null);

  useEffect(() => {
    // Pre-populate phone number if user has one
    const user = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')!) : null;
    if (user && user.phone_number) {
      setForm(prev => ({ ...prev, phone_number: user.phone_number }));
    }
  }, []);

  const validatePhoneNumber = (phone: string) => {
    return /^\+?[1-9]\d{1,14}$/.test(phone.replace(/\s+/g, ''));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validatePhoneNumber(form.phone_number)) {
      setError('Please enter a valid phone number in E.164 format');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      const response = await send_phone_otp(form);
      setOtpResponse({
        expires_in: response.expires_in,
        attempts_remaining: response.attempts_remaining
      });
      setSuccess(true);
      
      // Navigate to verification page with phone number
      setTimeout(() => {
        navigate('/verify-otp', { 
          state: { 
            phone_number: form.phone_number,
            method: form.method,
            expires_in: response.expires_in,
            attempts_remaining: response.attempts_remaining
          }
        });
      }, 1500);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div>
        <h1 className="page-title">OTP Sent Successfully</h1>
        <div className="card">
          <div className="card-body" style={{ textAlign: 'center' }}>
            <h3 style={{ color: 'var(--success)', marginBottom: '16px' }}>
              ✓ Verification Code Sent
            </h3>
            <p>
              A {form.method === 'sms' ? 'text message' : 'voice call'} with your verification code 
              has been sent to <strong>{form.phone_number}</strong>
            </p>
            {otpResponse && (
              <div style={{ margin: '20px 0', color: 'var(--text-muted)' }}>
                <p>Code expires in: {Math.floor(otpResponse.expires_in / 60)} minutes</p>
                <p>Attempts remaining: {otpResponse.attempts_remaining}</p>
              </div>
            )}
            <p style={{ color: 'var(--text-muted)' }}>
              Redirecting to verification page...
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h1 className="page-title">Phone Verification</h1>
      <p className="page-subtitle">Send an OTP code to verify your phone number</p>
      
      <div className="card" style={{ maxWidth: '500px' }}>
        <div className="card-header">
          <h3 className="card-title">Send Verification Code</h3>
        </div>
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            {error && (
              <div style={{ color: 'var(--danger)', marginBottom: '16px', textAlign: 'center' }}>
                {error}
              </div>
            )}
            
            <div className="form-group">
              <label className="form-label">Phone Number *</label>
              <input
                type="tel"
                className={`form-input ${form.phone_number && !validatePhoneNumber(form.phone_number) ? 'error' : ''}`}
                value={form.phone_number}
                onChange={(e) => setForm({ ...form, phone_number: e.target.value })}
                required
                maxLength={20}
                placeholder="+1 (555) 123-4567"
              />
              {form.phone_number && !validatePhoneNumber(form.phone_number) && (
                <div className="form-error">Please enter a valid phone number</div>
              )}
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                Include country code (e.g., +1 for US/Canada)
              </div>
            </div>
            
            <div className="form-group">
              <label className="form-label">Delivery Method *</label>
              <div style={{ display: 'grid', gap: '8px' }}>
                {METHOD_OPTIONS.map(method => (
                  <label key={method} className="checkbox-label">
                    <input
                      type="radio"
                      name="method"
                      value={method}
                      checked={form.method === method}
                      onChange={(e) => setForm({ ...form, method: e.target.value as Method })}
                      style={{ width: '16px', height: '16px', marginRight: '8px' }}
                    />
                    {method === 'sms' ? 'SMS Text Message' : 'Voice Call'}
                  </label>
                ))}
              </div>
            </div>
            
            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading || !validatePhoneNumber(form.phone_number)}
                style={{ flex: 1 }}
              >
                {loading ? 'Sending OTP...' : 'Send Verification Code'}
              </button>
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="btn btn-secondary"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
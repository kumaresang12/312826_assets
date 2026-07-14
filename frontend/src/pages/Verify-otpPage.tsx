import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { verify_phone_otp, send_phone_otp } from '../api-client';
import type { PhoneOTPVerificationRequest } from '../types';

export default function VerifyOtpPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState<PhoneOTPVerificationRequest>({
    phone_number: '',
    otp_code: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const [attemptsRemaining, setAttemptsRemaining] = useState<number | null>(null);
  const [digits, setDigits] = useState(['', '', '', '', '', '']);

  useEffect(() => {
    // Get phone number from state or localStorage
    const stateData = location.state as any;
    const user = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')!) : null;
    
    if (stateData && stateData.phone_number) {
      setForm(prev => ({ ...prev, phone_number: stateData.phone_number }));
      setAttemptsRemaining(stateData.attempts_remaining || null);
    } else if (user && user.phone_number) {
      setForm(prev => ({ ...prev, phone_number: user.phone_number }));
    } else {
      // No phone number available, redirect to send OTP page
      navigate('/send-otp');
      return;
    }
  }, [location.state, navigate]);

  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendTimer]);

  useEffect(() => {
    // Auto-submit when all 6 digits are entered
    const otpCode = digits.join('');
    if (otpCode.length === 6) {
      setForm(prev => ({ ...prev, otp_code: otpCode }));
      handleVerify(otpCode);
    } else {
      setForm(prev => ({ ...prev, otp_code: otpCode }));
    }
  }, [digits]);

  const handleDigitChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return; // Only allow digits
    
    const newDigits = [...digits];
    newDigits[index] = value.slice(-1); // Only take last character
    setDigits(newDigits);
    
    // Auto-focus next input
    if (value && index < 5) {
      const nextInput = document.querySelector(`[data-digit-index="${index + 1}"]`) as HTMLInputElement;
      nextInput?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      const prevInput = document.querySelector(`[data-digit-index="${index - 1}"]`) as HTMLInputElement;
      prevInput?.focus();
    }
  };

  const handleVerify = async (otpCode?: string) => {
    const code = otpCode || form.otp_code;
    
    if (code.length !== 6) {
      setError('Please enter a 6-digit verification code');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      const response = await verify_phone_otp({
        phone_number: form.phone_number,
        otp_code: code
      });
      
      if (response.success) {
        // Update user data in localStorage if available
        const user = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')!) : null;
        if (user) {
          user.phone_verified = true;
          if (response.new_tier) {
            user.access_tier = response.new_tier;
          }
          localStorage.setItem('user', JSON.stringify(user));
        }
        
        alert('Phone number verified successfully!');
        navigate('/dashboard');
      }
    } catch (e) {
      setError((e as Error).message);
      setAttemptsRemaining(prev => prev ? prev - 1 : null);
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    try {
      setResending(true);
      setError(null);
      
      const response = await send_phone_otp({
        phone_number: form.phone_number,
        method: 'sms' // Default to SMS for resend
      });
      
      setAttemptsRemaining(response.attempts_remaining);
      setResendTimer(60); // 60 second cooldown
      setDigits(['', '', '', '', '', '']); // Clear current input
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setResending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleVerify();
  };

  return (
    <div>
      <h1 className="page-title">Verify Phone Number</h1>
      <p className="page-subtitle">Enter the 6-digit code sent to {form.phone_number}</p>
      
      <div className="card" style={{ maxWidth: '500px' }}>
        <div className="card-header">
          <h3 className="card-title">Enter Verification Code</h3>
        </div>
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            {error && (
              <div style={{ color: 'var(--danger)', marginBottom: '16px', textAlign: 'center' }}>
                {error}
              </div>
            )}
            
            {attemptsRemaining !== null && (
              <div style={{ color: 'var(--text-muted)', marginBottom: '16px', textAlign: 'center' }}>
                Attempts remaining: {attemptsRemaining}
              </div>
            )}
            
            <div className="form-group">
              <label className="form-label" style={{ textAlign: 'center', display: 'block' }}>
                Verification Code
              </label>
              <div className="otp-input">
                {digits.map((digit, index) => (
                  <input
                    key={index}
                    type="text"
                    className="otp-digit"
                    data-digit-index={index}
                    value={digit}
                    onChange={(e) => handleDigitChange(index, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(index, e)}
                    maxLength={1}
                    autoComplete="off"
                  />
                ))}
              </div>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading || form.otp_code.length !== 6}
                style={{ width: '100%' }}
              >
                {loading ? 'Verifying...' : 'Verify Code'}
              </button>
              
              <div style={{ textAlign: 'center' }}>
                {resendTimer > 0 ? (
                  <span style={{ color: 'var(--text-muted)' }}>
                    Resend code in {resendTimer}s
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleResendOtp}
                    className="auth-link"
                    style={{ border: 'none', background: 'none', cursor: 'pointer' }}
                    disabled={resending}
                  >
                    {resending ? 'Sending...' : "Didn't receive code? Resend"}
                  </button>
                )}
              </div>
              
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="btn btn-secondary"
                style={{ width: '100%' }}
              >
                Back to Dashboard
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
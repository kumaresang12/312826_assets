import { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { verify_email, resend_otp } from '../api-client';
export default function VerifyEmailPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const email = (location.state as { email?: string })?.email || '';
  const userId = (location.state as { userId?: string })?.userId || '';
  useEffect(() => {
    if (!email) {
      navigate('/register');
    }
  }, [email, navigate]);
  const handleOtpChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };
  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };
  const handleVerify = async () => {
    const otpCode = otp.join('');
    if (otpCode.length !== 6) {
      setError('Please enter the complete 6-digit code');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await verify_email({ email, otp_code: otpCode });
      navigate('/register', { state: { step: 3, userId, email } });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleResend = async () => {
    setLoading(true);
    setError(null);
    try {
      await resend_otp({ email });
      setToast('Verification code resent successfully');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-logo">
          <h1>Neo Student</h1>
        </div>
        <h2 className="auth-title">Verify Your Email</h2>
        <p className="auth-subtitle">We sent a 6-digit code to {email}</p>
        {error && <div style={{ color: 'var(--danger)', marginBottom: '1rem', textAlign: 'center', fontSize: '0.875rem' }}>{error}</div>}
        <div className="otp-input">
          {otp.map((digit, index) => (
            <input
              key={index}
              ref={el => inputRefs.current[index] = el}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={e => handleOtpChange(index, e.target.value)}
              onKeyDown={e => handleKeyDown(index, e)}
            />
          ))}
        </div>
        <button className="btn btn-primary" style={{ width: '100%' }} onClick={handleVerify} disabled={loading}>
          {loading ? 'Verifying...' : 'Verify Email'}
        </button>
        <div className="auth-link">
          Didn't receive the code?{' '}
          <button onClick={handleResend} disabled={loading}
            style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontWeight: 500 }}>
            Resend Code
          </button>
        </div>
      </div>
      {toast && <div className="toast success">{toast}</div>}
    </div>
  );
}
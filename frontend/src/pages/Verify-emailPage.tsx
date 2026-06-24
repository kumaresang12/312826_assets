import { useState, useRef, useEffect } from 'react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import { verify_email, resend_otp } from '../api-client';
export default function VerifyEmailPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const emailFromState = (location.state as { email?: string } | null)?.email || '';
  const [email, setEmail] = useState(emailFromState);
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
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
  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const otpString = otp.join('');
    if (otpString.length !== 6) {
      setError('Please enter the complete 6-digit code');
      return;
    }
    if (!email) {
      setError('Email is required');
      return;
    }
    setLoading(true);
    try {
      await verify_email({ email, otp: otpString });
      setSuccess(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleResend = async () => {
    if (!email) {
      setError('Email is required');
      return;
    }
    setResending(true);
    setError(null);
    try {
      await resend_otp({ email });
      setToast('OTP resent successfully!');
      setOtp(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setResending(false);
    }
  };
  if (success) {
    return (
      <div className="auth-container">
        <div className="auth-card text-center">
          <svg viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2" width="64" height="64" style={{ margin: '0 auto 1rem' }}>
            <circle cx="12" cy="12" r="10"/>
            <path d="M9 12l2 2 4-4"/>
          </svg>
          <h1 style={{ marginBottom: '0.5rem' }}>Email Verified!</h1>
          <p style={{ color: 'var(--color-text-muted)', marginBottom: '1.5rem' }}>Your account has been activated successfully.</p>
          <Link to="/login" className="btn btn-primary">Continue to Login</Link>
        </div>
      </div>
    );
  }
  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <h1>Verify Your Email</h1>
          <p>Enter the 6-digit code sent to your email</p>
        </div>
        {error && <div className="toast toast-error" style={{ position: 'static', marginBottom: '1rem' }}>{error}</div>}
        <form onSubmit={handleVerify}>
          {!emailFromState && (
            <div className="form-group">
              <label className="form-label">Email</label>
              <input type="email" className="form-input" value={email} onChange={e => setEmail(e.target.value)} placeholder="Enter your email" required />
            </div>
          )}
          <div className="otp-container">
            {otp.map((digit, index) => (
              <input key={index} ref={el => inputRefs.current[index] = el} type="text" inputMode="numeric" maxLength={1} className="otp-input" value={digit} onChange={e => handleOtpChange(index, e.target.value)} onKeyDown={e => handleKeyDown(index, e)} autoFocus={index === 0} />
            ))}
          </div>
          <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
            {loading ? <><span className="spinner"></span> Verifying...</> : 'Verify Email'}
          </button>
        </form>
        <p className="text-center mt-2">
          Didn't receive the code?{' '}
          <button onClick={handleResend} disabled={resending} className="link" style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
            {resending ? 'Resending...' : 'Resend OTP'}
          </button>
        </p>
        <p className="text-center mt-1">
          <Link to="/login" className="link">Back to Login</Link>
        </p>
      </div>
      {toast && <div className="toast toast-success">{toast}</div>}
    </div>
  );
}
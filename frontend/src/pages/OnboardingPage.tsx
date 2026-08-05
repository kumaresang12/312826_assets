import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  start_onboarding,
  update_onboarding_session,
  send_email_otp,
  verify_email_otp,
  send_sms_otp,
  verify_sms_otp,
  complete_onboarding,
  list_countries
} from '../api-client';
import type { OnboardingSessionResponse, OnboardingUpdateRequest, CountryItem } from '../types';

const STEPS = ['Personal Info', 'Contact', 'Address', 'Email OTP', 'SMS OTP'];

export default function OnboardingPage() {
  const navigate = useNavigate();
  const [session, setSession] = useState<OnboardingSessionResponse | null>(null);
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [countries, setCountries] = useState<CountryItem[]>([]);
  const [form, setForm] = useState<OnboardingUpdateRequest>({
    first_name: '',
    last_name: '',
    date_of_birth: '',
    email: '',
    mobile_number: '',
    address_line_1: '',
    city: '',
    postal_code: '',
    country: ''
  });
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [cooldown, setCooldown] = useState(0);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);
  const cooldownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      try {
        const [sess, ctry] = await Promise.all([start_onboarding(), list_countries()]);
        setSession(sess);
        setCountries(ctry.items);
        setStep(sess.current_step);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    init();
    return () => {
      if (cooldownRef.current) clearInterval(cooldownRef.current);
    };
  }, []);

  const startCooldown = (seconds: number) => {
    setCooldown(seconds);
    if (cooldownRef.current) clearInterval(cooldownRef.current);
    cooldownRef.current = setInterval(() => {
      setCooldown(prev => {
        if (prev <= 1) {
          if (cooldownRef.current) clearInterval(cooldownRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleInputChange = (field: keyof OnboardingUpdateRequest, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const handleOtpChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);
    if (value && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const validateStep1 = () => {
    if (!form.first_name?.trim()) return 'First name is required';
    if (!form.last_name?.trim()) return 'Last name is required';
    if (!form.date_of_birth) return 'Date of birth is required';
    return null;
  };

  const validateStep2 = () => {
    if (!form.email?.trim()) return 'Email is required';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return 'Invalid email format';
    if (!form.mobile_number?.trim()) return 'Mobile number is required';
    if (!/^\+[1-9]\d{9,14}$/.test(form.mobile_number)) return 'Mobile number must start with + and country code';
    return null;
  };

  const validateStep3 = () => {
    if (!form.address_line_1?.trim()) return 'Address is required';
    if (!form.city?.trim()) return 'City is required';
    if (!form.postal_code?.trim()) return 'Postal code is required';
    if (!form.country) return 'Country is required';
    return null;
  };

  const handleNext = async () => {
    if (!session) return;
    setError(null);
    setLoading(true);
    try {
      if (step === 1) {
        const err = validateStep1();
        if (err) { setError(err); setLoading(false); return; }
        await update_onboarding_session(session.id, {
          first_name: form.first_name,
          last_name: form.last_name,
          date_of_birth: form.date_of_birth
        });
        setStep(2);
      } else if (step === 2) {
        const err = validateStep2();
        if (err) { setError(err); setLoading(false); return; }
        await update_onboarding_session(session.id, {
          email: form.email,
          mobile_number: form.mobile_number
        });
        setStep(3);
      } else if (step === 3) {
        const err = validateStep3();
        if (err) { setError(err); setLoading(false); return; }
        await update_onboarding_session(session.id, {
          address_line_1: form.address_line_1,
          city: form.city,
          postal_code: form.postal_code,
          country: form.country
        });
        const otpRes = await send_email_otp(session.id);
        const cooldownSecs = Math.max(0, Math.floor((new Date(otpRes.resend_available_at).getTime() - Date.now()) / 1000));
        startCooldown(cooldownSecs);
        setStep(4);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyEmail = async () => {
    if (!session) return;
    const code = otp.join('');
    if (code.length !== 6) { setError('Please enter the 6-digit code'); return; }
    setError(null);
    setLoading(true);
    try {
      const res = await verify_email_otp(session.id, { otp_code: code });
      if (res.verified) {
        const otpRes = await send_sms_otp(session.id);
        const cooldownSecs = Math.max(0, Math.floor((new Date(otpRes.resend_available_at).getTime() - Date.now()) / 1000));
        startCooldown(cooldownSecs);
        setOtp(['', '', '', '', '', '']);
        setStep(5);
      } else {
        setError(res.message || 'Verification failed');
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifySms = async () => {
    if (!session) return;
    const code = otp.join('');
    if (code.length !== 6) { setError('Please enter the 6-digit code'); return; }
    setError(null);
    setLoading(true);
    try {
      const res = await verify_sms_otp(session.id, { otp_code: code });
      if (res.verified) {
        const customer = await complete_onboarding(session.id);
        navigate('/onboarding/complete', { state: { customerId: customer.customer_id } });
      } else {
        setError(res.message || 'Verification failed');
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleResendEmail = async () => {
    if (!session || cooldown > 0) return;
    setLoading(true);
    try {
      const otpRes = await send_email_otp(session.id);
      const cooldownSecs = Math.max(0, Math.floor((new Date(otpRes.resend_available_at).getTime() - Date.now()) / 1000));
      startCooldown(cooldownSecs);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleResendSms = async () => {
    if (!session || cooldown > 0) return;
    setLoading(true);
    try {
      const otpRes = await send_sms_otp(session.id);
      const cooldownSecs = Math.max(0, Math.floor((new Date(otpRes.resend_available_at).getTime() - Date.now()) / 1000));
      startCooldown(cooldownSecs);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    setError(null);
    setOtp(['', '', '', '', '', '']);
    setStep(prev => Math.max(1, prev - 1));
  };

  if (loading && !session) {
    return (
      <div className="wizard-container">
        <div className="loading"><div className="spinner"></div>Loading...</div>
      </div>
    );
  }

  return (
    <div className="wizard-container">
      <div className="wizard-progress">
        {STEPS.map((s, i) => (
          <div key={s} className={`wizard-step ${step === i + 1 ? 'active' : ''} ${step > i + 1 ? 'completed' : ''}`}>
            <div className="wizard-step-number">{step > i + 1 ? '✓' : i + 1}</div>
            <span className="wizard-step-label">{s}</span>
          </div>
        ))}
      </div>
      <div className="wizard-content">
        {step === 1 && (
          <>
            <h2 className="wizard-title">Personal Information</h2>
            <p className="wizard-subtitle">Please enter your personal details</p>
            <div className="form-group">
              <label className="form-label">First Name *</label>
              <input
                type="text"
                className={`form-input ${error && !form.first_name ? 'error' : ''}`}
                value={form.first_name || ''}
                onChange={e => handleInputChange('first_name', e.target.value)}
                placeholder="Enter first name"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Last Name *</label>
              <input
                type="text"
                className="form-input"
                value={form.last_name || ''}
                onChange={e => handleInputChange('last_name', e.target.value)}
                placeholder="Enter last name"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Date of Birth *</label>
              <input
                type="date"
                className="form-input"
                value={form.date_of_birth || ''}
                onChange={e => handleInputChange('date_of_birth', e.target.value)}
              />
            </div>
          </>
        )}
        {step === 2 && (
          <>
            <h2 className="wizard-title">Contact Details</h2>
            <p className="wizard-subtitle">We'll use this to verify your identity</p>
            <div className="form-group">
              <label className="form-label">Email Address *</label>
              <input
                type="email"
                className="form-input"
                value={form.email || ''}
                onChange={e => handleInputChange('email', e.target.value)}
                placeholder="you@example.com"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Mobile Number *</label>
              <input
                type="tel"
                className="form-input"
                value={form.mobile_number || ''}
                onChange={e => handleInputChange('mobile_number', e.target.value)}
                placeholder="+1234567890"
              />
              <small style={{ color: 'var(--gray-500)', fontSize: '0.75rem' }}>
                Include country code (e.g., +1 for US)
              </small>
            </div>
          </>
        )}
        {step === 3 && (
          <>
            <h2 className="wizard-title">Address Information</h2>
            <p className="wizard-subtitle">Please enter your residential address</p>
            <div className="form-group">
              <label className="form-label">Address *</label>
              <input
                type="text"
                className="form-input"
                value={form.address_line_1 || ''}
                onChange={e => handleInputChange('address_line_1', e.target.value)}
                placeholder="Street address"
              />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">City *</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.city || ''}
                  onChange={e => handleInputChange('city', e.target.value)}
                  placeholder="City"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Postal Code *</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.postal_code || ''}
                  onChange={e => handleInputChange('postal_code', e.target.value)}
                  placeholder="Postal code"
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Country *</label>
              <select
                className="form-select"
                value={form.country || ''}
                onChange={e => handleInputChange('country', e.target.value)}
              >
                <option value="">Select country</option>
                {countries.map(c => (
                  <option key={c.code} value={c.code}>{c.name}</option>
                ))}
              </select>
            </div>
          </>
        )}
        {step === 4 && (
          <>
            <h2 className="wizard-title">Verify Email</h2>
            <p className="wizard-subtitle">Enter the 6-digit code sent to {form.email}</p>
            <div className="otp-container">
              {otp.map((digit, i) => (
                <input
                  key={i}
                  ref={el => { otpRefs.current[i] = el; }}
                  type="text"
                  className="otp-input"
                  value={digit}
                  onChange={e => handleOtpChange(i, e.target.value)}
                  onKeyDown={e => handleOtpKeyDown(i, e)}
                  maxLength={1}
                />
              ))}
            </div>
            <div className={`resend-link ${cooldown > 0 ? 'disabled' : ''}`}>
              {cooldown > 0 ? (
                <span>Resend available in {cooldown}s</span>
              ) : (
                <a onClick={handleResendEmail}>Resend OTP</a>
              )}
            </div>
          </>
        )}
        {step === 5 && (
          <>
            <h2 className="wizard-title">Verify Mobile</h2>
            <p className="wizard-subtitle">Enter the 6-digit code sent to {form.mobile_number}</p>
            <div className="otp-container">
              {otp.map((digit, i) => (
                <input
                  key={i}
                  ref={el => { otpRefs.current[i] = el; }}
                  type="text"
                  className="otp-input"
                  value={digit}
                  onChange={e => handleOtpChange(i, e.target.value)}
                  onKeyDown={e => handleOtpKeyDown(i, e)}
                  maxLength={1}
                />
              ))}
            </div>
            <div className={`resend-link ${cooldown > 0 ? 'disabled' : ''}`}>
              {cooldown > 0 ? (
                <span>Resend available in {cooldown}s</span>
              ) : (
                <a onClick={handleResendSms}>Resend OTP</a>
              )}
            </div>
          </>
        )}
        {error && <p className="form-error" style={{ textAlign: 'center', marginTop: '1rem' }}>{error}</p>}
        <div className="wizard-actions">
          {step > 1 && step < 4 ? (
            <button className="btn btn-secondary" onClick={handleBack} disabled={loading}>Back</button>
          ) : <div></div>}
          {step < 4 && (
            <button className="btn btn-primary" onClick={handleNext} disabled={loading}>
              {loading ? 'Processing...' : 'Next'}
            </button>
          )}
          {step === 4 && (
            <button className="btn btn-primary" onClick={handleVerifyEmail} disabled={loading}>
              {loading ? 'Verifying...' : 'Verify Email'}
            </button>
          )}
          {step === 5 && (
            <button className="btn btn-primary" onClick={handleVerifySms} disabled={loading}>
              {loading ? 'Completing...' : 'Complete Registration'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
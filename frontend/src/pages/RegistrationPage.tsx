import { useState, useEffect } from 'react';
import { create_customer, send_otp, verify_otp, resend_otp } from '../api-client';
import type { CustomerCreateRequest } from '../types';

type Step = 'personal' | 'contact' | 'verification' | 'complete';

function RegistrationPage() {
  const [step, setStep] = useState<Step>('personal');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [customerId, setCustomerId] = useState<string>('');
  const [sessionId, setSessionId] = useState<string>('');
  const [otpCode, setOtpCode] = useState(['', '', '', '', '', '']);
  const [resendCooldown, setResendCooldown] = useState(0);
  
  const [form, setForm] = useState<CustomerCreateRequest>({
    first_name: '',
    last_name: '',
    email: '',
    phone_number: '',
    password: '',
    date_of_birth: '',
    address: '',
    city: '',
    state: '',
    postal_code: '',
    country: ''
  });

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendCooldown]);

  const handleNext = async () => {
    if (step === 'personal') {
      if (!form.first_name || !form.last_name) {
        setToast('Please fill in required fields');
        return;
      }
      setStep('contact');
    } else if (step === 'contact') {
      if (!form.email || !form.phone_number || !form.password) {
        setToast('Please fill in required fields');
        return;
      }
      try {
        setLoading(true);
        const customer = await create_customer(form);
        setCustomerId(customer.id);
        
        const otpResponse = await send_otp({
          phone_number: form.phone_number,
          customer_id: customer.id
        });
        setSessionId(otpResponse.session_id);
        setStep('verification');
        setToast('OTP sent to your phone number');
      } catch (err) {
        setToast((err as Error).message);
      } finally {
        setLoading(false);
      }
    }
  };

  const handleOtpChange = (index: number, value: string) => {
    if (value.length > 1) return;
    
    const newOtp = [...otpCode];
    newOtp[index] = value;
    setOtpCode(newOtp);
    
    // Auto-focus next input
    if (value && index < 5) {
      const nextInput = document.getElementById(`otp-${index + 1}`);
      nextInput?.focus();
    }
  };

  const handleVerifyOtp = async () => {
    const code = otpCode.join('');
    if (code.length !== 6) {
      setToast('Please enter all 6 digits');
      return;
    }
    
    try {
      setLoading(true);
      await verify_otp({
        session_id: sessionId,
        otp_code: code
      });
      setStep('complete');
      setToast('Registration completed successfully!');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    try {
      setLoading(true);
      await resend_otp({ session_id: sessionId });
      setResendCooldown(30);
      setToast('OTP resent successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const getStepNumber = (currentStep: Step) => {
    const steps = ['personal', 'contact', 'verification', 'complete'];
    return steps.indexOf(currentStep) + 1;
  };

  const isStepCompleted = (targetStep: Step) => {
    const steps = ['personal', 'contact', 'verification', 'complete'];
    return steps.indexOf(targetStep) < steps.indexOf(step);
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Customer Registration</h1>
        <p className="page-subtitle">Create your account with SMS verification</p>
      </div>

      <div className="registration-progress">
        <div className={`progress-step ${step === 'personal' ? 'active' : ''} ${isStepCompleted('personal') ? 'completed' : ''}`}>
          <div className="progress-circle">1</div>
          <div className="progress-label">Personal Info</div>
        </div>
        <div className={`progress-step ${step === 'contact' ? 'active' : ''} ${isStepCompleted('contact') ? 'completed' : ''}`}>
          <div className="progress-circle">2</div>
          <div className="progress-label">Contact Info</div>
        </div>
        <div className={`progress-step ${step === 'verification' ? 'active' : ''} ${isStepCompleted('verification') ? 'completed' : ''}`}>
          <div className="progress-circle">3</div>
          <div className="progress-label">Verification</div>
        </div>
        <div className={`progress-step ${step === 'complete' ? 'active' : ''} ${isStepCompleted('complete') ? 'completed' : ''}`}>
          <div className="progress-circle">4</div>
          <div className="progress-label">Complete</div>
        </div>
      </div>

      <div className="card">
        {step === 'personal' && (
          <div>
            <h2>Personal Information</h2>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">First Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.first_name}
                  onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                  required
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">Last Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.last_name}
                  onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                  required
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">Date of Birth</label>
                <input
                  type="date"
                  className="form-input"
                  value={form.date_of_birth}
                  onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">Address</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">City</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">State</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">Postal Code</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.postal_code}
                  onChange={(e) => setForm({ ...form, postal_code: e.target.value })}
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">Country</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.country}
                  onChange={(e) => setForm({ ...form, country: e.target.value })}
                />
              </div>
            </div>
            
            <button onClick={handleNext} className="btn btn-primary" disabled={loading}>
              Next
            </button>
          </div>
        )}

        {step === 'contact' && (
          <div>
            <h2>Contact Information</h2>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Email Address *</label>
                <input
                  type="email"
                  className="form-input"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">Phone Number *</label>
                <input
                  type="tel"
                  className="form-input"
                  placeholder="+1234567890"
                  value={form.phone_number}
                  onChange={(e) => setForm({ ...form, phone_number: e.target.value })}
                  required
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">Password *</label>
                <input
                  type="password"
                  className="form-input"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  required
                  minLength={12}
                />
              </div>
            </div>
            
            <div style={{ display: 'flex', gap: '1rem' }}>
              <button onClick={() => setStep('personal')} className="btn" disabled={loading}>
                Back
              </button>
              <button onClick={handleNext} className="btn btn-primary" disabled={loading}>
                {loading ? 'Creating Account...' : 'Create Account'}
              </button>
            </div>
          </div>
        )}

        {step === 'verification' && (
          <div>
            <h2>Phone Verification</h2>
            <p>Enter the 6-digit code sent to {form.phone_number}</p>
            
            <div className="otp-input">
              {otpCode.map((digit, index) => (
                <input
                  key={index}
                  id={`otp-${index}`}
                  type="text"
                  maxLength={1}
                  className="otp-digit"
                  value={digit}
                  onChange={(e) => handleOtpChange(index, e.target.value)}
                />
              ))}
            </div>
            
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
              <button onClick={handleVerifyOtp} className="btn btn-primary" disabled={loading}>
                {loading ? 'Verifying...' : 'Verify Code'}
              </button>
              
              {resendCooldown > 0 ? (
                <button className="btn" disabled>
                  Resend in {resendCooldown}s
                </button>
              ) : (
                <button onClick={handleResendOtp} className="btn" disabled={loading}>
                  Resend Code
                </button>
              )}
            </div>
          </div>
        )}

        {step === 'complete' && (
          <div className="empty-state">
            <div className="empty-state-title">Registration Complete!</div>
            <div className="empty-state-text">
              Your account has been successfully created and verified.
            </div>
            <button onClick={() => window.location.href = '/customers'} className="btn btn-primary">
              View Customer Portal
            </button>
          </div>
        )}
      </div>

      {toast && (
        <div className={`toast ${toast.includes('Error') || toast.includes('Please') ? 'error' : ''}`}>
          {toast}
        </div>
      )}
    </div>
  );
}

export default RegistrationPage;
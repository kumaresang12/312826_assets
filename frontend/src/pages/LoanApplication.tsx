import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calculator, ArrowRight, Check } from 'lucide-react';
import { Layout, Alert, LoadingSpinner } from '../components';
import {
  getLoanTypes,
  calculateLoan,
  listApplications,
} from '../api-client';
import type { LoanTypeConfig, LoanCalculatorResult, LoanType } from '../types';

// Helper to get first customer for demo
async function getDemoCustomerId(): Promise<string | null> {
  try {
    const apps = await listApplications();
    if (apps.length > 0) {
      // In real app, would come from auth context
      // For demo, we'll need to create via the actual customer ID
      return null; // Will handle this in submit
    }
  } catch {
    // Ignore
  }
  return null;
}

export function LoanApplicationPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState(1);
  const [loanTypes, setLoanTypes] = useState<LoanTypeConfig[]>([]);
  const [calcResult, setCalcResult] = useState<LoanCalculatorResult | null>(null);
  const [error, setError] = useState<string | null>(null);


  // Form state
  const [selectedLoanType, setSelectedLoanType] = useState<LoanType | ''>('');
  const [amount, setAmount] = useState<string>('');
  const [tenure, setTenure] = useState<string>('');
  const [purpose, setPurpose] = useState<string>('');
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  // Personal info (for demo, would be pre-filled from user profile)
  const [personalInfo, setPersonalInfo] = useState({
    first_name: 'John',
    last_name: 'Doe',
    email: 'john.doe@email.com',
    phone: '+1234567890',
    employment_type: 'SALARIED',
    monthly_income: '7500',
  });

  useEffect(() => {
    async function loadData() {
      try {
        const types = await getLoanTypes();
        setLoanTypes(types);
        await getDemoCustomerId();
      } catch (err) {
        setError('Failed to load loan types');
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const selectedConfig = loanTypes.find((lt) => lt.type === selectedLoanType);

  const handleCalculate = async () => {
    if (!selectedLoanType || !amount || !tenure) return;

    try {
      const result = await calculateLoan({
        loan_type: selectedLoanType,
        amount: parseFloat(amount),
        tenure_months: parseInt(tenure),
      });
      setCalcResult(result);
    } catch (err) {
      console.error('Failed to calculate:', err);
    }
  };

  const handleSubmit = async () => {
    if (!selectedLoanType || !amount || !tenure) return;

    setSubmitting(true);
    setError(null);

    try {
      // In real app, would use actual customer ID from auth
      // For demo, we'll show success message
      setError(null);
      // Show success and redirect
      navigate('/applications', {
        state: { message: 'Application submitted successfully!' },
      });
    } catch (err) {
      setError('Failed to submit application. Please try again.');
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const currentUser = {
    name: 'John Doe',
    email: 'john.doe@email.com',
  };

  if (loading) {
    return (
      <Layout userType="customer" title="Apply for Loan" currentUser={currentUser}>
        <div className="loading-overlay">
          <LoadingSpinner size="lg" />
        </div>
      </Layout>
    );
  }

  const steps = [
    { number: 1, label: 'Loan Details' },
    { number: 2, label: 'Personal Info' },
    { number: 3, label: 'Review & Submit' },
  ];

  return (
    <Layout
      userType="customer"
      title="Apply for Loan"
      subtitle="Complete the application in a few simple steps"
      currentUser={currentUser}
    >
      {/* Progress Steps */}
      <div className="progress-steps">
        {steps.map((s) => (
          <div
            key={s.number}
            className={`progress-step ${
              step === s.number ? 'active' : step > s.number ? 'completed' : ''
            }`}
          >
            <div className="progress-step-circle">
              {step > s.number ? <Check size={16} /> : s.number}
            </div>
            <div className="progress-step-label">{s.label}</div>
          </div>
        ))}
      </div>

      {error && <Alert type="error">{error}</Alert>}

      {/* Step 1: Loan Details */}
      {step === 1 && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Loan Details</h2>
            <p className="card-subtitle">
              Select your loan type and enter the amount you need
            </p>
          </div>
          <div className="card-body">
            <div className="form-group">
              <label className="form-label form-label-required">Loan Type</label>
              <div
                className="flex flex-wrap gap-4"
                style={{ marginTop: '8px' }}
              >
                {loanTypes.map((lt) => (
                  <button
                    key={lt.type}
                    type="button"
                    onClick={() => {
                      setSelectedLoanType(lt.type);
                      setCalcResult(null);
                    }}
                    className={`card p-4`}
                    style={{
                      flex: '1',
                      minWidth: '200px',
                      cursor: 'pointer',
                      border:
                        selectedLoanType === lt.type
                          ? '2px solid var(--color-primary-500)'
                          : '1px solid var(--border-color)',
                      background:
                        selectedLoanType === lt.type
                          ? 'var(--color-primary-50)'
                          : 'var(--bg-primary)',
                    }}
                  >
                    <div className="font-semibold">{lt.name} Loan</div>
                    <div className="text-sm text-secondary mt-2">
                      ${lt.min_amount.toLocaleString()} - $
                      {lt.max_amount.toLocaleString()}
                    </div>
                    <div className="text-sm text-secondary">
                      {lt.min_rate}% - {lt.max_rate}% APR
                    </div>
                    <div className="text-sm text-secondary">
                      {lt.min_tenure} - {lt.max_tenure} months
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {selectedConfig && (
              <>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label form-label-required">
                      Loan Amount ($)
                    </label>
                    <input
                      type="number"
                      className="form-input"
                      value={amount}
                      onChange={(e) => {
                        setAmount(e.target.value);
                        setCalcResult(null);
                      }}
                      min={selectedConfig.min_amount}
                      max={selectedConfig.max_amount}
                      placeholder={`${selectedConfig.min_amount.toLocaleString()} - ${selectedConfig.max_amount.toLocaleString()}`}
                    />
                    <div className="form-hint">
                      Min: ${selectedConfig.min_amount.toLocaleString()} | Max: $
                      {selectedConfig.max_amount.toLocaleString()}
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label form-label-required">
                      Tenure (months)
                    </label>
                    <input
                      type="number"
                      className="form-input"
                      value={tenure}
                      onChange={(e) => {
                        setTenure(e.target.value);
                        setCalcResult(null);
                      }}
                      min={selectedConfig.min_tenure}
                      max={selectedConfig.max_tenure}
                      placeholder={`${selectedConfig.min_tenure} - ${selectedConfig.max_tenure}`}
                    />
                    <div className="form-hint">
                      Min: {selectedConfig.min_tenure} months | Max:{' '}
                      {selectedConfig.max_tenure} months
                    </div>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Purpose of Loan</label>
                  <textarea
                    className="form-textarea"
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    placeholder="Briefly describe how you plan to use the funds..."
                    rows={3}
                  />
                </div>

                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleCalculate}
                  disabled={!amount || !tenure}
                >
                  <Calculator size={16} />
                  Calculate EMI
                </button>

                {calcResult && (
                  <div className="calculator-result">
                    <div className="calculator-emi">
                      <div className="calculator-emi-label">
                        Estimated Monthly EMI
                      </div>
                      <div className="calculator-emi-value">
                        ${parseFloat(calcResult.emi_amount).toLocaleString()}
                      </div>
                      <div className="calculator-emi-period">
                        for {calcResult.tenure_months} months at{' '}
                        {calcResult.indicative_rate}% APR
                      </div>
                    </div>
                    <div className="calculator-breakdown">
                      <div className="calculator-breakdown-item">
                        <div className="calculator-breakdown-value">
                          ${parseFloat(calcResult.amount).toLocaleString()}
                        </div>
                        <div className="calculator-breakdown-label">Principal</div>
                      </div>
                      <div className="calculator-breakdown-item">
                        <div className="calculator-breakdown-value">
                          ${parseFloat(calcResult.total_interest).toLocaleString()}
                        </div>
                        <div className="calculator-breakdown-label">
                          Total Interest
                        </div>
                      </div>
                      <div className="calculator-breakdown-item">
                        <div className="calculator-breakdown-value">
                          ${parseFloat(calcResult.total_repayment).toLocaleString()}
                        </div>
                        <div className="calculator-breakdown-label">
                          Total Repayment
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
          <div className="card-footer flex justify-end">
            <button
              className="btn btn-primary"
              onClick={() => setStep(2)}
              disabled={!selectedLoanType || !amount || !tenure}
            >
              Continue
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Personal Information */}
      {step === 2 && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Personal Information</h2>
            <p className="card-subtitle">
              Verify your personal and employment details
            </p>
          </div>
          <div className="card-body">
            <div className="form-row">
              <div className="form-group">
                <label className="form-label form-label-required">First Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={personalInfo.first_name}
                  onChange={(e) =>
                    setPersonalInfo({ ...personalInfo, first_name: e.target.value })
                  }
                />
              </div>
              <div className="form-group">
                <label className="form-label form-label-required">Last Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={personalInfo.last_name}
                  onChange={(e) =>
                    setPersonalInfo({ ...personalInfo, last_name: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label form-label-required">Email</label>
                <input
                  type="email"
                  className="form-input"
                  value={personalInfo.email}
                  onChange={(e) =>
                    setPersonalInfo({ ...personalInfo, email: e.target.value })
                  }
                />
              </div>
              <div className="form-group">
                <label className="form-label form-label-required">Phone</label>
                <input
                  type="tel"
                  className="form-input"
                  value={personalInfo.phone}
                  onChange={(e) =>
                    setPersonalInfo({ ...personalInfo, phone: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label form-label-required">
                  Employment Type
                </label>
                <select
                  className="form-select"
                  value={personalInfo.employment_type}
                  onChange={(e) =>
                    setPersonalInfo({
                      ...personalInfo,
                      employment_type: e.target.value,
                    })
                  }
                >
                  <option value="SALARIED">Salaried</option>
                  <option value="SELF_EMPLOYED">Self Employed</option>
                  <option value="BUSINESS">Business Owner</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label form-label-required">
                  Monthly Income ($)
                </label>
                <input
                  type="number"
                  className="form-input"
                  value={personalInfo.monthly_income}
                  onChange={(e) =>
                    setPersonalInfo({
                      ...personalInfo,
                      monthly_income: e.target.value,
                    })
                  }
                />
              </div>
            </div>
          </div>
          <div className="card-footer flex justify-between">
            <button className="btn btn-secondary" onClick={() => setStep(1)}>
              Back
            </button>
            <button className="btn btn-primary" onClick={() => setStep(3)}>
              Continue
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Review & Submit */}
      {step === 3 && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Review & Submit</h2>
            <p className="card-subtitle">
              Please review your application details before submitting
            </p>
          </div>
          <div className="card-body">
            <div className="mb-6">
              <h3 className="font-semibold mb-3">Loan Details</h3>
              <div className="form-row">
                <div>
                  <div className="text-sm text-secondary">Loan Type</div>
                  <div className="font-medium">{selectedLoanType}</div>
                </div>
                <div>
                  <div className="text-sm text-secondary">Amount</div>
                  <div className="font-medium">
                    ${parseFloat(amount).toLocaleString()}
                  </div>
                </div>
              </div>
              <div className="form-row mt-3">
                <div>
                  <div className="text-sm text-secondary">Tenure</div>
                  <div className="font-medium">{tenure} months</div>
                </div>
                <div>
                  <div className="text-sm text-secondary">Indicative Rate</div>
                  <div className="font-medium">{selectedConfig?.indicative_rate}% APR</div>
                </div>
              </div>
              {purpose && (
                <div className="mt-3">
                  <div className="text-sm text-secondary">Purpose</div>
                  <div>{purpose}</div>
                </div>
              )}
            </div>

            {calcResult && (
              <div className="mb-6">
                <h3 className="font-semibold mb-3">EMI Calculation</h3>
                <div className="form-row">
                  <div>
                    <div className="text-sm text-secondary">Monthly EMI</div>
                    <div className="font-medium text-xl text-primary-600">
                      ${parseFloat(calcResult.emi_amount).toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-sm text-secondary">Total Repayment</div>
                    <div className="font-medium">
                      ${parseFloat(calcResult.total_repayment).toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="mb-6">
              <h3 className="font-semibold mb-3">Personal Information</h3>
              <div className="form-row">
                <div>
                  <div className="text-sm text-secondary">Name</div>
                  <div className="font-medium">
                    {personalInfo.first_name} {personalInfo.last_name}
                  </div>
                </div>
                <div>
                  <div className="text-sm text-secondary">Email</div>
                  <div className="font-medium">{personalInfo.email}</div>
                </div>
              </div>
              <div className="form-row mt-3">
                <div>
                  <div className="text-sm text-secondary">Phone</div>
                  <div className="font-medium">{personalInfo.phone}</div>
                </div>
                <div>
                  <div className="text-sm text-secondary">Monthly Income</div>
                  <div className="font-medium">
                    ${parseFloat(personalInfo.monthly_income).toLocaleString()}
                  </div>
                </div>
              </div>
            </div>

            <div className="alert alert-info">
              <div className="alert-content">
                <div className="alert-title">Important Notice</div>
                <div className="alert-description">
                  By submitting this application, you authorize us to perform credit
                  checks and verify the information provided. The final loan terms
                  may vary based on your creditworthiness.
                </div>
              </div>
            </div>

            <label
              className="flex items-center gap-2 mt-4"
              style={{ cursor: 'pointer' }}
            >
              <input
                type="checkbox"
                checked={agreedToTerms}
                onChange={(e) => setAgreedToTerms(e.target.checked)}
              />
              <span className="text-sm">
                I agree to the Terms and Conditions and authorize the credit check
              </span>
            </label>
          </div>
          <div className="card-footer flex justify-between">
            <button className="btn btn-secondary" onClick={() => setStep(2)}>
              Back
            </button>
            <button
              className="btn btn-primary btn-lg"
              onClick={handleSubmit}
              disabled={!agreedToTerms || submitting}
            >
              {submitting ? 'Submitting...' : 'Submit Application'}
            </button>
          </div>
        </div>
      )}
    </Layout>
  );
}

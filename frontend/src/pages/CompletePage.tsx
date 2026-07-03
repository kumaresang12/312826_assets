import { useState } from 'react';
import { complete_onboarding_step } from '../api-client';
import type { CompleteOnboardingStepRequest } from '../types';

export default function CompletePage() {
  const [form, setForm] = useState<CompleteOnboardingStepRequest>({
    student_id: '',
    completion_data: null,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await complete_onboarding_step('step-id', form);
      setSuccess(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="card">
        <div className="card-body" style={{ textAlign: 'center' }}>
          <div style={{ color: 'var(--success)', marginBottom: '1rem' }}>
            ✓ Step completed successfully!
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Complete Step</h1>
        <p className="page-description">Mark an onboarding step as complete</p>
      </div>

      <div className="card">
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Student ID</label>
              <input
                type="text"
                className="form-input"
                value={form.student_id}
                onChange={(e) => setForm({ ...form, student_id: e.target.value })}
                required
              />
            </div>

            {error && (
              <div className="form-error" style={{ marginBottom: '1rem' }}>
                {error}
              </div>
            )}

            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Completing...' : 'Complete Step'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
import { useState, useEffect } from 'react';
import type { VerifyPatientRequest, VerifyPatientResponse } from '../types';
import { verify_patient_identity } from '../api-client';

export default function VerifyPage() {
  const [form, setForm] = useState<VerifyPatientRequest>({
    first_name: '',
    last_name: '',
    date_of_birth: '',
    address: '',
  });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<VerifyPatientResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const response = await verify_patient_identity(form);
      setResult(response);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 0.8) return 'var(--success)';
    if (score >= 0.6) return 'var(--warning)';
    return 'var(--danger)';
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Patient Identity Verification</h1>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">3-Point Identity Check</h3>
        </div>
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            <div className="form-grid form-grid-2">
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
                <label className="form-label">Date of Birth *</label>
                <input
                  type="date"
                  className="form-input"
                  value={form.date_of_birth}
                  onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
                  required
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Address *</label>
              <textarea
                className="form-textarea"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                required
              />
            </div>
            <button 
              type="submit" 
              className="btn btn-primary"
              disabled={loading}
            >
              {loading ? 'Verifying...' : 'Verify Patient'}
            </button>
          </form>
        </div>
      </div>

      {error && (
        <div className="error">{error}</div>
      )}

      {result && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Verification Results</h3>
            <div 
              className="badge"
              style={{ 
                backgroundColor: getScoreColor(result.verification_score),
                color: 'white'
              }}
            >
              Score: {Math.round(result.verification_score * 100)}%
            </div>
          </div>
          <div className="card-body">
            {result.matches.length === 0 ? (
              <div className="empty-state">
                <p>No matching patients found</p>
              </div>
            ) : (
              <div>
                <h4>Matching Patients ({result.matches.length})</h4>
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>MRN</th>
                        <th>Name</th>
                        <th>Date of Birth</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.matches.map(patient => (
                        <tr key={patient.id}>
                          <td>{patient.mrn}</td>
                          <td>{patient.first_name} {patient.last_name}</td>
                          <td>{new Date(patient.date_of_birth).toLocaleDateString()}</td>
                          <td>
                            <span className={`badge badge-${patient.admission_status === 'admitted' ? 'success' : 'secondary'}`}>
                              {patient.admission_status.replace('_', ' ')}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
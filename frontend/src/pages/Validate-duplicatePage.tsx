import React, { useState } from 'react';
import { validate_patient_duplicate } from '../api-client';
import type { PatientResponse } from '../types';

export default function ValidateDuplicatePage() {
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    date_of_birth: '',
    phone: ''
  });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    has_duplicates: boolean;
    potential_matches: PatientResponse[];
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const response = await validate_patient_duplicate(form);
      setResult(response);
      setToast('Duplicate validation completed');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Validate Patient Duplicates</h1>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Check for Potential Duplicates</h2>
        </div>
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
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
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input
                  type="tel"
                  className="form-input"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Checking...' : 'Check for Duplicates'}
            </button>
          </form>
        </div>
      </div>

      {result && (
        <div className="card" style={{ marginTop: '2rem' }}>
          <div className="card-header">
            <h2 className="card-title">Validation Results</h2>
          </div>
          <div className="card-body">
            {result.has_duplicates ? (
              <div>
                <div className="status-badge" style={{ background: 'var(--warning-light)', color: 'var(--warning-color)', marginBottom: '1rem' }}>
                  Potential duplicates found ({result.potential_matches.length})
                </div>
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>MRN</th>
                        <th>Name</th>
                        <th>Date of Birth</th>
                        <th>Phone</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.potential_matches.map((match) => (
                        <tr key={match.id}>
                          <td>{match.mrn}</td>
                          <td>{match.first_name} {match.last_name}</td>
                          <td>{match.date_of_birth}</td>
                          <td>{match.phone}</td>
                          <td>
                            <span className={`status-badge status-${match.status}`}>
                              {match.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="status-badge status-active">
                No duplicates found - safe to proceed
              </div>
            )}
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('completed') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}
import { useState } from 'react';
import { check_patient_duplicates } from '../api-client';
import type { DuplicateCheckRequest, DuplicateCheckResponse } from '../types';
export default function CheckDuplicatesPage() {
  const [form, setForm] = useState<DuplicateCheckRequest>({ first_name: '', last_name: '', date_of_birth: '', mobile_phone: '' });
  const [result, setResult] = useState<DuplicateCheckResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handleCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await check_patient_duplicates(form);
      setResult(res);
    } catch (err) { setError((err as Error).message); }
    finally { setLoading(false); }
  };
  return (
    <div style={{ maxWidth: 600 }}>
      <h2 className="page-title" style={{ marginBottom: 20 }}>Check Patient Duplicates</h2>
      <div className="card" style={{ padding: 24 }}>
        <form onSubmit={handleCheck}>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">First Name <span className="required">*</span></label>
              <input className="form-input" value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Last Name <span className="required">*</span></label>
              <input className="form-input" value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Date of Birth <span className="required">*</span></label>
              <input type="date" className="form-input" value={form.date_of_birth} onChange={e => setForm({ ...form, date_of_birth: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Mobile Phone <span className="required">*</span></label>
              <input type="tel" className="form-input" value={form.mobile_phone} onChange={e => setForm({ ...form, mobile_phone: e.target.value })} required />
            </div>
          </div>
          <button type="submit" className="btn btn-primary" style={{ marginTop: 16 }} disabled={loading}>
            {loading ? 'Checking...' : 'Check for Duplicates'}
          </button>
        </form>
        {error && <div style={{ marginTop: 16, color: 'var(--danger)' }}>{error}</div>}
        {result && (
          <div style={{ marginTop: 24 }}>
            {result.has_potential_duplicates ? (
              <div className="warning-banner">
                <div className="warning-title">⚠️ Potential Duplicates Found</div>
                <ul className="warning-list">
                  {result.potential_duplicates.map(d => (
                    <li key={d.patient.id}>{d.patient.first_name} {d.patient.last_name} ({d.patient.patient_id}) - {d.match_score}% match</li>
                  ))}
                </ul>
              </div>
            ) : (
              <div style={{ padding: 16, background: '#DCFCE7', borderRadius: 8, color: '#166534' }}>
                ✓ No duplicates found. Safe to create new patient.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
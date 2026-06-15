import { useState } from 'react';
import { check_student_duplicate } from '../api-client';
import type { StudentResponse } from '../types';
export default function CheckDuplicatePage() {
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [result, setResult] = useState<{ is_duplicate: boolean; matches: StudentResponse[]; confidence_score: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const handleCheck = async () => {
    if (!email) return;
    setLoading(true);
    try {
      const res = await check_student_duplicate({ email, first_name: firstName || undefined, last_name: lastName || undefined });
      setResult(res);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Check Duplicate</h1><p className="page-subtitle">Check for duplicate student records</p></div>
      <div className="card">
        <div className="card-body">
          <div className="form-group"><label className="form-label required">Email</label><input className="form-input" type="email" value={email} onChange={e => setEmail(e.target.value)} /></div>
          <div className="form-row">
            <div className="form-group"><label className="form-label">First Name</label><input className="form-input" value={firstName} onChange={e => setFirstName(e.target.value)} /></div>
            <div className="form-group"><label className="form-label">Last Name</label><input className="form-input" value={lastName} onChange={e => setLastName(e.target.value)} /></div>
          </div>
          <button className="btn btn-primary" onClick={handleCheck} disabled={loading}>{loading ? 'Checking...' : 'Check Duplicate'}</button>
        </div>
      </div>
      {result && (
        <div className="card" style={{marginTop:20}}>
          <div className="card-header"><h3 className="card-title">Results</h3></div>
          <div className="card-body">
            <p><strong>Is Duplicate:</strong> {result.is_duplicate ? 'Yes' : 'No'}</p>
            <p><strong>Confidence Score:</strong> {(result.confidence_score * 100).toFixed(1)}%</p>
            {result.matches.length > 0 && (
              <div style={{marginTop:16}}>
                <h4>Matches:</h4>
                {result.matches.map(m => <div key={m.id} style={{padding:12,background:'var(--color-bg-tertiary)',borderRadius:'var(--radius-md)',marginTop:8}}>{m.student_number} - {m.user?.full_name}</div>)}
              </div>
            )}
          </div>
        </div>
      )}
      {toast && <div className="toast error" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}
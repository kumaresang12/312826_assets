import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { update_program_interest, list_programs } from '../api-client';
import type { ProgramInterestRequest, ProgramResponse, Semester } from '../types';
import { SEMESTER_OPTIONS } from '../types';
const currentYear = new Date().getFullYear();
const years = Array.from({ length: 7 }, (_, i) => currentYear + i);
export default function ProgramInterestPage() {
  const navigate = useNavigate();
  const sessionId = sessionStorage.getItem('registration_session_id') || '';
  const [programs, setPrograms] = useState<ProgramResponse[]>([]);
  const [selectedPrograms, setSelectedPrograms] = useState<string[]>([]);
  const [form, setForm] = useState<Omit<ProgramInterestRequest, 'program_ids'>>({
    intended_start_semester: 'fall',
    intended_start_year: currentYear + 1
  });
  const [loading, setLoading] = useState(false);
  const [loadingPrograms, setLoadingPrograms] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await list_programs({ is_active: true });
        setPrograms(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoadingPrograms(false);
      }
    };
    load();
  }, []);
  const handleToggleProgram = (programId: string) => {
    setSelectedPrograms(prev => {
      if (prev.includes(programId)) {
        return prev.filter(id => id !== programId);
      }
      if (prev.length >= 3) {
        return prev;
      }
      return [...prev, programId];
    });
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedPrograms.length === 0) {
      setError('Please select at least one program');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await update_program_interest(sessionId, {
        program_ids: selectedPrograms,
        intended_start_semester: form.intended_start_semester,
        intended_start_year: form.intended_start_year
      });
      navigate('/register/submit');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="registration-container">
      <div className="registration-card">
        <div className="registration-header">
          <h1>Program Interest</h1>
          <p>Select your preferred programs</p>
        </div>
        <div className="registration-body">
          <div className="step-indicator">
            <div className="step completed">✓</div>
            <div className="step-connector completed" />
            <div className="step completed">✓</div>
            <div className="step-connector completed" />
            <div className="step completed">✓</div>
            <div className="step-connector completed" />
            <div className="step completed">✓</div>
            <div className="step-connector completed" />
            <div className="step active">5</div>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Select Programs * (up to 3)</label>
              {loadingPrograms ? (
                <div className="loading"><div className="spinner" />Loading programs...</div>
              ) : (
                <div style={{ maxHeight: '200px', overflow: 'auto', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.5rem' }}>
                  {programs.map(p => (
                    <label key={p.id} className="checkbox-label" style={{ padding: '0.5rem', display: 'flex', borderBottom: '1px solid var(--border)' }}>
                      <input
                        type="checkbox"
                        checked={selectedPrograms.includes(p.id)}
                        onChange={() => handleToggleProgram(p.id)}
                        disabled={!selectedPrograms.includes(p.id) && selectedPrograms.length >= 3}
                      />
                      <div>
                        <div style={{ fontWeight: '500' }}>{p.name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{p.department} • {p.code}</div>
                      </div>
                    </label>
                  ))}
                </div>
              )}
              <div style={{ marginTop: '0.5rem', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                Selected: {selectedPrograms.length}/3
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Intended Start Semester</label>
                <select className="form-select" value={form.intended_start_semester || ''} onChange={e => setForm(prev => ({ ...prev, intended_start_semester: e.target.value as Semester }))}>
                  <option value="">Select semester</option>
                  {SEMESTER_OPTIONS.map(s => (
                    <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Intended Start Year</label>
                <select className="form-select" value={form.intended_start_year || ''} onChange={e => setForm(prev => ({ ...prev, intended_start_year: Number(e.target.value) }))}>
                  <option value="">Select year</option>
                  {years.map(y => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>
            </div>
            {error && <div className="form-error" style={{ marginBottom: '1rem' }}>{error}</div>}
            <div className="form-actions">
              <button type="button" className="btn btn-secondary" onClick={() => navigate('/register/education')}>Back</button>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Saving...' : 'Review & Submit'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
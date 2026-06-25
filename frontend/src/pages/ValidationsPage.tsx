import { useEffect, useState } from 'react';
import { list_validations, delete_validation } from '../api-client';
import type { ValidationResponse, ValidationType } from '../types';
import { VALIDATION_TYPE_OPTIONS } from '../types';
interface ValidationsPageProps {
  waveId: string;
}
export default function ValidationsPage({ waveId }: ValidationsPageProps) {
  const [validations, setValidations] = useState<ValidationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<ValidationType | ''>('');
  const loadValidations = async () => {
    setLoading(true);
    try {
      const params = filterType ? { validation_type: filterType } : {};
      const res = await list_validations(waveId, params);
      setValidations(res.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadValidations();
  }, [waveId, filterType]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this validation record?')) return;
    try {
      await delete_validation(id);
      setValidations((prev) => prev.filter((v) => v.id !== id));
      setToast('Validation deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        Loading validations...
      </div>
    );
  }
  if (error) {
    return <div style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  }
  return (
    <div>
      <div className="filters" style={{ marginBottom: '1rem' }}>
        <select
          className="filter-select"
          value={filterType}
          onChange={(e) => setFilterType(e.target.value as ValidationType | '')}
        >
          <option value="">All Types</option>
          {VALIDATION_TYPE_OPTIONS.map((t) => (
            <option key={t} value={t}>{t.replace('_', ' ')}</option>
          ))}
        </select>
      </div>
      {validations.length === 0 ? (
        <p style={{ color: 'var(--text-muted)' }}>No validations found.</p>
      ) : (
        <div className="validation-list">
          {validations.map((v) => (
            <div key={v.id} className="validation-item">
              <div className="validation-info">
                <span className="pill pill-blue">{v.validation_type.replace('_', ' ')}</span>
                <span>Score: <strong>{v.score}</strong> / {v.target_score}</span>
                {v.passed ? <span className="check-icon">✓ Passed</span> : <span className="x-icon">✗ Failed</span>}
              </div>
              <div className="actions">
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginRight: '0.5rem' }}>
                  {new Date(v.created_at).toLocaleDateString()}
                </span>
                <button className="icon-btn danger" onClick={() => handleDelete(v.id)} title="Delete">
                  <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
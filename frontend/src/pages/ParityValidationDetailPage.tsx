import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_parity_validation } from '../api-client';
import type { ParityValidationResponse } from '../types';

export default function ParityValidationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<ParityValidationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try { const d = await get_parity_validation(id); setItem(d); }
      catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);

  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (error || !item) return <div className="empty-state"><div className="empty-title">Error</div><div className="empty-text">{error || 'Not found'}</div><button className="btn btn-primary" onClick={() => navigate('/parity')}>Back</button></div>;

  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">Parity Validation</h1>
          <div className="detail-meta">
            <span className={`pill ${item.validation_result === 'matched' ? 'pill-green' : item.validation_result === 'partial' ? 'pill-yellow' : 'pill-red'}`}>{item.validation_result}</span>
            <span className="detail-meta-item">{new Date(item.validated_at).toLocaleString()}</span>
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
        </div>
      </div>
      <div className="detail-section">
        <h3 className="detail-section-title">Results</h3>
        <div className="card">
          <div className="detail-grid">
            <div className="detail-field"><div className="detail-field-label">Parity Percentage</div><div className="detail-field-value" style={{ fontSize: 24, fontWeight: 700 }}>{item.parity_percentage.toFixed(1)}%</div></div>
            <div className="detail-field"><div className="detail-field-label">Playwright Run</div><div className="detail-field-value">{item.playwright_tests_run}</div></div>
            <div className="detail-field"><div className="detail-field-label">Playwright Passed</div><div className="detail-field-value">{item.playwright_tests_passed} ({(item.playwright_pass_rate * 100).toFixed(1)}%)</div></div>
            <div className="detail-field"><div className="detail-field-label">Selenium Run</div><div className="detail-field-value">{item.selenium_tests_run}</div></div>
            <div className="detail-field"><div className="detail-field-label">Selenium Passed</div><div className="detail-field-value">{item.selenium_tests_passed} ({(item.selenium_pass_rate * 100).toFixed(1)}%)</div></div>
          </div>
          {item.notes && <div style={{ marginTop: 16 }}><div className="detail-field-label">Notes</div><div className="detail-field-value">{item.notes}</div></div>}
        </div>
      </div>
      {item.mismatched_tests.length > 0 && (
        <div className="detail-section">
          <h3 className="detail-section-title">Mismatched Tests ({item.mismatched_tests.length})</h3>
          <div className="card">
            {item.mismatched_tests.map(testId => (
              <div key={testId} style={{ padding: '8px 0', borderBottom: '1px solid var(--border-color)' }}>
                <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/selenium-tests/${testId}`)}>{testId}</button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
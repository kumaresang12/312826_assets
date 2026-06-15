import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_test_execution } from '../api-client';
import type { TestExecutionResponse } from '../types';

export default function ExecutionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<TestExecutionResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try { const d = await get_test_execution(id); setItem(d); }
      catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);

  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (error || !item) return <div className="empty-state"><div className="empty-title">Error</div><div className="empty-text">{error || 'Not found'}</div><button className="btn btn-primary" onClick={() => navigate('/executions')}>Back</button></div>;

  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{item.selenium_test_name}</h1>
          <div className="detail-meta">
            <span className={`pill ${item.result === 'passed' ? 'pill-green' : item.result === 'failed' ? 'pill-red' : 'pill-orange'}`}>{item.result}</span>
            <span className="detail-meta-item">{new Date(item.executed_at).toLocaleString()}</span>
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
        </div>
      </div>
      <div className="detail-section">
        <h3 className="detail-section-title">Execution Details</h3>
        <div className="card">
          <div className="detail-grid">
            <div className="detail-field"><div className="detail-field-label">Browser</div><div className="detail-field-value"><span className="pill pill-purple">{item.browser}</span></div></div>
            <div className="detail-field"><div className="detail-field-label">Mode</div><div className="detail-field-value">{item.execution_mode}</div></div>
            <div className="detail-field"><div className="detail-field-label">Duration</div><div className="detail-field-value">{item.duration_ms ? `${item.duration_ms}ms` : 'N/A'}</div></div>
          </div>
          <div style={{ marginTop: 16 }}><button className="btn btn-secondary" onClick={() => navigate(`/selenium-tests/${item.selenium_test_id}`)}>View Test</button></div>
        </div>
      </div>
      {item.error_message && (
        <div className="detail-section">
          <h3 className="detail-section-title">Error Message</h3>
          <div className="code-block" style={{ color: 'var(--accent-red)' }}>{item.error_message}</div>
        </div>
      )}
      {item.stack_trace && (
        <div className="detail-section">
          <h3 className="detail-section-title">Stack Trace</h3>
          <div className="code-block">{item.stack_trace}</div>
        </div>
      )}
      {item.logs && (
        <div className="detail-section">
          <h3 className="detail-section-title">Logs</h3>
          <div className="code-block">{item.logs}</div>
        </div>
      )}
      {item.screenshot_url && (
        <div className="detail-section">
          <h3 className="detail-section-title">Screenshot</h3>
          <div className="card"><a href={item.screenshot_url} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">View Screenshot</a></div>
        </div>
      )}
    </div>
  );
}
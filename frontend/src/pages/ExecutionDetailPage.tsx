import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_execution, abort_execution } from '../api-client';
import { ExecutionResponse } from '../types';
export default function ExecutionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [execution, setExecution] = useState<ExecutionResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [aborting, setAborting] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const data = await get_execution(id);
        setExecution(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const handleAbort = async () => {
    if (!id || !window.confirm('Are you sure you want to abort this execution?')) return;
    setAborting(true);
    try {
      const updated = await abort_execution(id);
      setExecution(updated);
      setToast('Execution aborted');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setAborting(false);
    }
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!execution) return <div className="error-message">Execution not found</div>;
  const canAbort = execution.status === 'pending' || execution.status === 'running';
  const passRate = execution.total_tests > 0 ? ((execution.passed_tests / execution.total_tests) * 100).toFixed(1) : '0';
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Execution {execution.execution_number}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          {canAbort && <button className="btn btn-danger" onClick={handleAbort} disabled={aborting}>{aborting ? 'Aborting...' : 'Abort'}</button>}
        </div>
      </div>
      <div className="card detail-card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill pill-${execution.status}`}>{execution.status}</span></div></div>
          <div className="detail-item"><div className="detail-label">Test Suite</div><div className="detail-value">{execution.test_suite_name}</div></div>
          <div className="detail-item"><div className="detail-label">Environment</div><div className="detail-value">{execution.environment_name}</div></div>
          <div className="detail-item"><div className="detail-label">Duration</div><div className="detail-value">{execution.duration_seconds !== null ? `${execution.duration_seconds.toFixed(1)}s` : 'In progress...'}</div></div>
          <div className="detail-item"><div className="detail-label">Parallel Threads</div><div className="detail-value">{execution.parallel_threads}</div></div>
          <div className="detail-item"><div className="detail-label">Fail Fast</div><div className="detail-value">{execution.fail_fast ? 'Yes' : 'No'}</div></div>
          <div className="detail-item"><div className="detail-label">Started At</div><div className="detail-value">{new Date(execution.started_at).toLocaleString()}</div></div>
          <div className="detail-item"><div className="detail-label">Completed At</div><div className="detail-value">{execution.completed_at ? new Date(execution.completed_at).toLocaleString() : '-'}</div></div>
        </div>
      </div>
      <h2 className="section-title">Test Results</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem' }}>
        <div className="card detail-card" style={{ textAlign: 'center' }}>
          <div className="detail-label">Total Tests</div>
          <div style={{ fontSize: '2rem', fontWeight: 700 }}>{execution.total_tests}</div>
        </div>
        <div className="card detail-card" style={{ textAlign: 'center' }}>
          <div className="detail-label">Passed</div>
          <div style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--color-success)' }}>{execution.passed_tests}</div>
        </div>
        <div className="card detail-card" style={{ textAlign: 'center' }}>
          <div className="detail-label">Failed</div>
          <div style={{ fontSize: '2rem', fontWeight: 700, color: execution.failed_tests > 0 ? 'var(--color-danger)' : 'inherit' }}>{execution.failed_tests}</div>
        </div>
        <div className="card detail-card" style={{ textAlign: 'center' }}>
          <div className="detail-label">Skipped</div>
          <div style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--color-text-muted)' }}>{execution.skipped_tests}</div>
        </div>
        <div className="card detail-card" style={{ textAlign: 'center' }}>
          <div className="detail-label">Pass Rate</div>
          <div style={{ fontSize: '2rem', fontWeight: 700, color: Number(passRate) >= 80 ? 'var(--color-success)' : Number(passRate) >= 50 ? 'var(--color-warning)' : 'var(--color-danger)' }}>{passRate}%</div>
        </div>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_execution, get_test } from '../api-client'
import type { Execution, Test } from '../types'

export default function ExecutionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [execution, setExecution] = useState<Execution | null>(null);
  const [test, setTest] = useState<Test | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadExecution = async () => {
      if (!id) return;
      try {
        setLoading(true);
        const executionData = await get_execution(id);
        setExecution(executionData);
        const testData = await get_test(executionData.test_id);
        setTest(testData);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadExecution();
  }, [id]);

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'queued': return 'badge-gray';
      case 'running': return 'badge-yellow';
      case 'passed': return 'badge-green';
      case 'failed': return 'badge-red';
      case 'error': return 'badge-orange';
      case 'timeout': return 'badge-purple';
      default: return 'badge-gray';
    }
  };

  const formatDuration = (ms: number | null) => {
    if (!ms) return 'Not completed';
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(1)}s`;
  };

  if (loading) return <div className="loading">Loading execution...</div>;
  if (error) return <div className="error">Error: {error}</div>;
  if (!execution) return <div className="error">Execution not found</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Execution Details</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
          {test && (
            <button className="btn btn-secondary" onClick={() => navigate(`/tests/${test.id}`)}>
              View Test
            </button>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Execution Details</h3>
        </div>
        <div className="card-content">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Test</div>
              <div className="detail-value">{test?.name || execution.test_id}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value">
                <span className={`badge ${getStatusBadgeClass(execution.status)}`}>{execution.status}</span>
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Started At</div>
              <div className="detail-value">{new Date(execution.started_at).toLocaleString()}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Completed At</div>
              <div className="detail-value">
                {execution.completed_at ? new Date(execution.completed_at).toLocaleString() : 'Not completed'}
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Duration</div>
              <div className="detail-value">{formatDuration(execution.duration_ms)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Coverage</div>
              <div className="detail-value">
                {execution.coverage_percentage ? (
                  <div>
                    <span>{execution.coverage_percentage}%</span>
                    <div className="progress-bar" style={{ marginTop: '0.5rem', width: '100px' }}>
                      <div className="progress-fill" style={{ width: `${execution.coverage_percentage}%` }} />
                    </div>
                  </div>
                ) : 'Not recorded'}
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Assertions Passed</div>
              <div className="detail-value">{execution.assertions_passed !== null ? execution.assertions_passed : 'Not recorded'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Assertions Failed</div>
              <div className="detail-value">{execution.assertions_failed !== null ? execution.assertions_failed : 'Not recorded'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created</div>
              <div className="detail-value">{new Date(execution.created_at).toLocaleString()}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Updated</div>
              <div className="detail-value">{new Date(execution.updated_at).toLocaleString()}</div>
            </div>
          </div>
          
          {execution.error_message && (
            <div style={{ marginTop: '2rem' }}>
              <div className="detail-label">Error Message</div>
              <div className="detail-value" style={{ marginTop: '0.5rem', padding: '1rem', backgroundColor: 'var(--color-red-100)', borderRadius: 'var(--border-radius)', whiteSpace: 'pre-wrap' }}>
                {execution.error_message}
              </div>
            </div>
          )}
          
          {execution.log_output && (
            <div style={{ marginTop: '2rem' }}>
              <div className="detail-label">Log Output</div>
              <div className="detail-value" style={{ marginTop: '0.5rem', padding: '1rem', backgroundColor: 'var(--color-gray-100)', borderRadius: 'var(--border-radius)', fontFamily: 'monospace', fontSize: '0.875rem', whiteSpace: 'pre-wrap', overflowX: 'auto' }}>
                {execution.log_output}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
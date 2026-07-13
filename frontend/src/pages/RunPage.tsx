import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_test_case, run_test_case, update_test_case } from '../api-client';
import type { TestCaseResponse, TestCaseRequest, TestExecutionResponse } from '../types';
import { TEST_CATEGORY_OPTIONS } from '../types';

export default function RunPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [testCase, setTestCase] = useState<TestCaseResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [executionResult, setExecutionResult] = useState<TestExecutionResponse | null>(null);
  const [running, setRunning] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [form, setForm] = useState<TestCaseRequest>({
    name: '',
    category: 'single',
    input_values: [],
    expected_output: [],
    description: ''
  });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadTestCase = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await get_test_case(id);
      setTestCase(data);
      setForm({
        name: data.name,
        category: data.category,
        input_values: data.input_values,
        expected_output: data.expected_output,
        description: data.description || ''
      });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTestCase();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleRun = async () => {
    if (!id) return;
    setRunning(true);
    try {
      const result = await run_test_case(id);
      setExecutionResult(result);
      if (testCase) {
        setTestCase({ ...testCase, status: result.status, last_run_at: result.executed_at });
      }
      setToast(`Test ${result.status === 'pass' ? 'passed' : 'failed'}`);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setRunning(false);
    }
  };

  const handleEdit = () => {
    setShowEditModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      const data = {
        ...form,
        input_values: typeof form.input_values === 'string' 
          ? (form.input_values as string).split(',').map((v: string) => v.trim()).filter(Boolean)
          : form.input_values,
        expected_output: typeof form.expected_output === 'string'
          ? (form.expected_output as string).split(',').map((v: string) => v.trim()).filter(Boolean)
          : form.expected_output
      };
      
      const updated = await update_test_case(id, data);
      setTestCase(updated);
      setShowEditModal(false);
      setToast('Test case updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  if (error) {
    return <div className="error">{error}</div>;
  }

  if (!testCase) {
    return <div className="error">Test case not found</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{testCase.name}</h1>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => navigate('/test-cases')}>
            Back
          </button>
          <button className="btn btn-secondary" onClick={handleEdit}>
            Edit
          </button>
          <button
            className="btn btn-success"
            onClick={handleRun}
            disabled={running}
          >
            {running ? 'Running...' : 'Run Test'}
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Test Case Details</h2>
        </div>
        <div className="card-content">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Name</div>
              <div className="detail-value">{testCase.name}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Category</div>
              <div className="detail-value">{testCase.category}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value">
                <span className={`pill pill-${testCase.status}`}>{testCase.status}</span>
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Last Run</div>
              <div className="detail-value">
                {testCase.last_run_at ? new Date(testCase.last_run_at).toLocaleString() : 'Never'}
              </div>
            </div>
          </div>
          {testCase.description && (
            <div className="detail-item">
              <div className="detail-label">Description</div>
              <div className="detail-value">{testCase.description}</div>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Test Data</h2>
        </div>
        <div className="card-content">
          <div className="comparison">
            <div className="comparison-section">
              <h3 className="comparison-title">Input Values</h3>
              <div className="array-display">
                [{testCase.input_values.map(v => `"${v}"`).join(', ')}]
              </div>
            </div>
            <div className="comparison-section">
              <h3 className="comparison-title">Expected Output</h3>
              <div className="array-display">
                [{testCase.expected_output.map(v => `"${v}"`).join(', ')}]
              </div>
            </div>
          </div>
        </div>
      </div>

      {executionResult && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Execution Result</h2>
          </div>
          <div className="card-content">
            <div className="detail-grid">
              <div className="detail-item">
                <div className="detail-label">Status</div>
                <div className="detail-value">
                  <span className={`pill pill-${executionResult.status}`}>{executionResult.status}</span>
                </div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Execution Time</div>
                <div className="detail-value">{executionResult.execution_time_ms}ms</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Executed At</div>
                <div className="detail-value">
                  {new Date(executionResult.executed_at).toLocaleString()}
                </div>
              </div>
            </div>

            <div className="comparison">
              <div className="comparison-section">
                <h3 className="comparison-title">Expected Output</h3>
                <div className="array-display">
                  [{executionResult.expected_output.map(v => `"${v}"`).join(', ')}]
                </div>
              </div>
              <div className="comparison-section">
                <h3 className="comparison-title">Actual Output</h3>
                <div className="array-display">
                  [{executionResult.actual_output.map(v => `"${v}"`).join(', ')}]
                </div>
              </div>
            </div>

            {executionResult.error_message && (
              <div className="detail-item">
                <div className="detail-label">Error Message</div>
                <div className="error">{executionResult.error_message}</div>
              </div>
            )}
          </div>
        </div>
      )}

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Test Case</h2>
              <button
                className="btn btn-sm btn-secondary"
                onClick={() => setShowEditModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                    maxLength={100}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Category</label>
                  <select
                    className="form-select"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value as any })}
                    required
                  >
                    {TEST_CATEGORY_OPTIONS.map(category => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Input Values (comma-separated)</label>
                  <textarea
                    className="form-textarea"
                    value={Array.isArray(form.input_values) ? form.input_values.join(', ') : String(form.input_values)}
                    onChange={(e) => setForm({ ...form, input_values: e.target.value.split(',').map(v => v.trim()).filter(Boolean) })}
                    required
                    placeholder="1, 2, 3, 4, 5"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Expected Output (comma-separated)</label>
                  <textarea
                    className="form-textarea"
                    value={Array.isArray(form.expected_output) ? form.expected_output.join(', ') : String(form.expected_output)}
                    onChange={(e) => setForm({ ...form, expected_output: e.target.value.split(',').map(v => v.trim()).filter(Boolean) })}
                    required
                    placeholder="5, 4, 3, 2, 1"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={form.description || ''}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    maxLength={500}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowEditModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={saving}
                >
                  {saving ? 'Saving...' : 'Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('success') || toast.includes('passed') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}
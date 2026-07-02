import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_test, update_test, run_test, get_component } from '../api-client'
import type { Test, TestRequest, Component } from '../types'
import { TEST_TYPE_OPTIONS } from '../types'

export default function TestDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [test, setTest] = useState<Test | null>(null);
  const [component, setComponent] = useState<Component | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<TestRequest | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [runningTest, setRunningTest] = useState(false);

  useEffect(() => {
    const loadTest = async () => {
      if (!id) return;
      try {
        setLoading(true);
        const testData = await get_test(id);
        setTest(testData);
        const componentData = await get_component(testData.component_id);
        setComponent(componentData);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadTest();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const openEditModal = () => {
    if (!test) return;
    setEditForm({
      component_id: test.component_id,
      name: test.name,
      description: test.description,
      type: test.type,
      test_class: test.test_class,
      test_method: test.test_method,
      expected_coverage: test.expected_coverage,
      timeout_seconds: test.timeout_seconds,
    });
    setShowEditModal(true);
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!test || !editForm) return;
    try {
      const updatedTest = await update_test(test.id, editForm);
      setTest(updatedTest);
      setShowEditModal(false);
      setEditForm(null);
      setToast('Test updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleRunTest = async () => {
    if (!test) return;
    setRunningTest(true);
    try {
      const updatedTest = await run_test(test.id);
      setTest(updatedTest);
      setToast('Test execution started');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setRunningTest(false);
    }
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'not_started': return 'badge-gray';
      case 'running': return 'badge-yellow';
      case 'passed': return 'badge-green';
      case 'failed': return 'badge-red';
      case 'skipped': return 'badge-blue';
      default: return 'badge-gray';
    }
  };

  if (loading) return <div className="loading">Loading test...</div>;
  if (error) return <div className="error">Error: {error}</div>;
  if (!test) return <div className="error">Test not found</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{test.name}</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
          <button className="btn btn-primary" onClick={openEditModal}>
            Edit
          </button>
          <button 
            className="btn btn-primary" 
            onClick={handleRunTest}
            disabled={runningTest}
          >
            {runningTest ? 'Running Test...' : 'Run Test'}
          </button>
          <button className="btn btn-secondary" onClick={() => navigate(`/executions?test_id=${test.id}`)}>
            View Executions
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Test Details</h3>
        </div>
        <div className="card-content">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Name</div>
              <div className="detail-value">{test.name}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Component</div>
              <div className="detail-value">{component?.name || test.component_id}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Type</div>
              <div className="detail-value">
                <span className="badge badge-gray">{test.type}</span>
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value">
                <span className={`badge ${getStatusBadgeClass(test.status)}`}>{test.status}</span>
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Test Class</div>
              <div className="detail-value">{test.test_class || 'Not specified'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Test Method</div>
              <div className="detail-value">{test.test_method || 'Not specified'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Expected Coverage</div>
              <div className="detail-value">{test.expected_coverage ? `${test.expected_coverage}%` : 'Not set'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Actual Coverage</div>
              <div className="detail-value">
                {test.actual_coverage ? (
                  <div>
                    <span>{test.actual_coverage}%</span>
                    <div className="progress-bar" style={{ marginTop: '0.5rem', width: '100px' }}>
                      <div className="progress-fill" style={{ width: `${test.actual_coverage}%` }} />
                    </div>
                  </div>
                ) : 'Not recorded'}
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Timeout</div>
              <div className="detail-value">{test.timeout_seconds} seconds</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created</div>
              <div className="detail-value">{new Date(test.created_at).toLocaleString()}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Updated</div>
              <div className="detail-value">{new Date(test.updated_at).toLocaleString()}</div>
            </div>
          </div>
          
          {test.description && (
            <div style={{ marginTop: '2rem' }}>
              <div className="detail-label">Description</div>
              <div className="detail-value" style={{ marginTop: '0.5rem', whiteSpace: 'pre-wrap' }}>
                {test.description}
              </div>
            </div>
          )}
        </div>
      </div>

      {showEditModal && editForm && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Test</h3>
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-content">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Name <span className="form-required">*</span></label>
                    <input
                      type="text"
                      className="input"
                      required
                      value={editForm.name}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, name: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Type <span className="form-required">*</span></label>
                    <select
                      className="select"
                      required
                      value={editForm.type}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, type: e.target.value as any } : null)}
                    >
                      {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Timeout (seconds)</label>
                    <input
                      type="number"
                      className="input"
                      min="1"
                      max="3600"
                      value={editForm.timeout_seconds}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, timeout_seconds: Number(e.target.value) } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Test Class</label>
                    <input
                      type="text"
                      className="input"
                      value={editForm.test_class || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, test_class: e.target.value || null } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Test Method</label>
                    <input
                      type="text"
                      className="input"
                      value={editForm.test_method || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, test_method: e.target.value || null } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Expected Coverage (%)</label>
                    <input
                      type="number"
                      className="input"
                      min="0"
                      max="100"
                      step="0.1"
                      value={editForm.expected_coverage || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, expected_coverage: e.target.value ? Number(e.target.value) : null } : null)}
                    />
                  </div>
                  <div className="form-group form-grid-full">
                    <label className="form-label">Description</label>
                    <textarea
                      className="textarea"
                      value={editForm.description || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, description: e.target.value || null } : null)}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Test
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}
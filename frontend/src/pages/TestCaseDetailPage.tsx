import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_test_case, update_test_case } from '../api-client';
import type { TestCaseResponse, TestCaseUpdate, TestResult } from '../types';
import { TEST_RESULT_OPTIONS } from '../types';
const resultColors: Record<TestResult, string> = {
  pending: 'pill-gray',
  passed: 'pill-green',
  failed: 'pill-red',
  skipped: 'pill-yellow',
};
export default function TestCaseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<TestCaseResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editData, setEditData] = useState<TestCaseUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_test_case(id);
        setItem(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openEdit = () => {
    if (!item) return;
    setEditData({
      name: item.name,
      description: item.description || '',
      steps: item.steps || '',
      expected_result: item.expected_result || '',
      result: item.result,
      executed_by: item.executed_by || '',
      notes: item.notes || '',
    });
    setShowEdit(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_test_case(id, editData);
      setItem(updated);
      setShowEdit(false);
      setToast('Test case updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  if (loading) return <div className="loading">Loading test case...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!item) return <div className="error-message">Test case not found</div>;
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{item.name}</h1>
          <span className={`pill ${resultColors[item.result]}`}>{item.result}</span>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-field">
              <div className="detail-label">Application</div>
              <div className="detail-value">{item.application_name}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Executed By</div>
              <div className="detail-value">{item.executed_by || '-'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Executed At</div>
              <div className="detail-value">{item.executed_at ? new Date(item.executed_at).toLocaleString() : '-'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Created</div>
              <div className="detail-value">{new Date(item.created_at).toLocaleString()}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Updated</div>
              <div className="detail-value">{new Date(item.updated_at).toLocaleString()}</div>
            </div>
          </div>
          {item.description && (
            <div className="detail-field" style={{ marginTop: '1rem' }}>
              <div className="detail-label">Description</div>
              <div className="detail-value">{item.description}</div>
            </div>
          )}
          {item.steps && (
            <div className="detail-field" style={{ marginTop: '1rem' }}>
              <div className="detail-label">Steps</div>
              <div className="detail-value" style={{ whiteSpace: 'pre-wrap' }}>{item.steps}</div>
            </div>
          )}
          {item.expected_result && (
            <div className="detail-field" style={{ marginTop: '1rem' }}>
              <div className="detail-label">Expected Result</div>
              <div className="detail-value">{item.expected_result}</div>
            </div>
          )}
          {item.notes && (
            <div className="detail-field" style={{ marginTop: '1rem' }}>
              <div className="detail-label">Notes</div>
              <div className="detail-value">{item.notes}</div>
            </div>
          )}
        </div>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Test Case</h2>
              <button className="modal-close" onClick={() => setShowEdit(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={editData.name || ''} onChange={(e) => setEditData({ ...editData, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editData.description || ''} onChange={(e) => setEditData({ ...editData, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Steps</label>
                <textarea className="form-textarea" value={editData.steps || ''} onChange={(e) => setEditData({ ...editData, steps: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Expected Result</label>
                <textarea className="form-textarea" value={editData.expected_result || ''} onChange={(e) => setEditData({ ...editData, expected_result: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Result <span className="required">*</span></label>
                <select className="form-select" value={editData.result || 'pending'} onChange={(e) => setEditData({ ...editData, result: e.target.value as TestResult })}>
                  {TEST_RESULT_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Executed By</label>
                <input className="form-input" value={editData.executed_by || ''} onChange={(e) => setEditData({ ...editData, executed_by: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editData.notes || ''} onChange={(e) => setEditData({ ...editData, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting} onClick={handleUpdate}>
                {submitting ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
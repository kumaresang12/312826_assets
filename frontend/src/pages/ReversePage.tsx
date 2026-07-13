import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_list, reverse_list, update_list } from '../api-client';
import type { LinkedListResponse, LinkedListRequest, ReversalResultResponse } from '../types';
import { NODE_TYPE_OPTIONS } from '../types';

export default function ReversePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [list, setList] = useState<LinkedListResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reversalResult, setReversalResult] = useState<ReversalResultResponse | null>(null);
  const [reversing, setReversing] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [form, setForm] = useState<LinkedListRequest>({
    name: '',
    node_type: 'Integer',
    values: [],
    description: ''
  });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadList = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await get_list(id);
      setList(data);
      setForm({
        name: data.name,
        node_type: data.node_type,
        values: data.values,
        description: data.description || ''
      });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadList();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleReverse = async () => {
    if (!id) return;
    setReversing(true);
    try {
      const result = await reverse_list(id);
      setReversalResult(result);
      setToast('List reversed successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setReversing(false);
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
        values: typeof form.values === 'string' 
          ? (form.values as string).split(',').map((v: string) => v.trim()).filter(Boolean)
          : form.values
      };
      
      const updated = await update_list(id, data);
      setList(updated);
      setShowEditModal(false);
      setToast('List updated successfully');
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

  if (!list) {
    return <div className="error">List not found</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{list.name}</h1>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => navigate('/lists')}>
            Back
          </button>
          <button className="btn btn-secondary" onClick={handleEdit}>
            Edit
          </button>
          <button
            className="btn btn-primary"
            onClick={handleReverse}
            disabled={reversing}
          >
            {reversing ? 'Reversing...' : 'Reverse'}
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">List Details</h2>
        </div>
        <div className="card-content">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Name</div>
              <div className="detail-value">{list.name}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Node Type</div>
              <div className="detail-value">{list.node_type}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Node Count</div>
              <div className="detail-value">{list.node_count}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value">
                <span className={`pill pill-${list.status}`}>{list.status}</span>
              </div>
            </div>
          </div>
          {list.description && (
            <div className="detail-item">
              <div className="detail-label">Description</div>
              <div className="detail-value">{list.description}</div>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Current List Visualization</h2>
        </div>
        <div className="card-content">
          <div className="visualization">
            <div className="node-container">
              {list.values.map((value, index) => (
                <React.Fragment key={index}>
                  <div className="node">{value}</div>
                  {index < list.values.length - 1 && <span className="arrow">→</span>}
                </React.Fragment>
              ))}
              {list.values.length === 0 && <div className="empty">Empty list</div>}
            </div>
          </div>
        </div>
      </div>

      {reversalResult && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Reversal Result</h2>
          </div>
          <div className="card-content">
            <div className="comparison">
              <div className="comparison-section">
                <h3 className="comparison-title">Original</h3>
                <div className="visualization">
                  <div className="node-container">
                    {reversalResult.original_values.map((value, index) => (
                      <React.Fragment key={index}>
                        <div className="node">{value}</div>
                        {index < reversalResult.original_values.length - 1 && <span className="arrow">→</span>}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              </div>
              <div className="comparison-section">
                <h3 className="comparison-title">Reversed</h3>
                <div className="visualization">
                  <div className="node-container">
                    {reversalResult.reversed_values.map((value, index) => (
                      <React.Fragment key={index}>
                        <div className="node">{value}</div>
                        {index < reversalResult.reversed_values.length - 1 && <span className="arrow">→</span>}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div className="detail-grid">
              <div className="detail-item">
                <div className="detail-label">Execution Time</div>
                <div className="detail-value">{reversalResult.execution_time_ms}ms</div>
              </div>
              {reversalResult.memory_usage && (
                <div className="detail-item">
                  <div className="detail-label">Memory Usage</div>
                  <div className="detail-value">{reversalResult.memory_usage}</div>
                </div>
              )}
            </div>
            {reversalResult.steps.length > 0 && (
              <div className="detail-item">
                <div className="detail-label">Algorithm Steps</div>
                <div className="array-display">
                  {reversalResult.steps.map((step, index) => (
                    <div key={index}>{index + 1}. {step}</div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit List</h2>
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
                  <label className="form-label required">Node Type</label>
                  <select
                    className="form-select"
                    value={form.node_type}
                    onChange={(e) => setForm({ ...form, node_type: e.target.value as any })}
                    required
                  >
                    {NODE_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Values (comma-separated)</label>
                  <textarea
                    className="form-textarea"
                    value={Array.isArray(form.values) ? form.values.join(', ') : String(form.values)}
                    onChange={(e) => setForm({ ...form, values: e.target.value.split(',').map(v => v.trim()).filter(Boolean) })}
                    required
                    placeholder="1, 2, 3, 4, 5"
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
        <div className={`toast ${toast.includes('success') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  get_work_item,
  update_work_item,
  delete_work_item,
  update_work_item_status,
  list_categories
} from '../api-client';
import type {
  WorkItemDetailResponse,
  WorkItemUpdateRequest,
  CategoryResponse,
  Status,
  Priority
} from '../types';
import { STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';

const WorkItemDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<WorkItemDetailResponse | null>(null);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [formData, setFormData] = useState<WorkItemUpdateRequest>({});
  const [statusData, setStatusData] = useState<{ status: Status; comment: string }>({ status: 'pending', comment: '' });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [itemRes, catsRes] = await Promise.all([
        get_work_item(id),
        list_categories()
      ]);
      setItem(itemRes);
      setCategories(catsRes);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const handleDelete = async () => {
    if (!id || !window.confirm('Delete this work item?')) return;
    try {
      await delete_work_item(id);
      showToast('Work item deleted', 'success');
      navigate('/worklist');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSubmitting(true);
    try {
      await update_work_item(id, formData);
      showToast('Work item updated', 'success');
      setShowEditModal(false);
      loadData();
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSubmitting(true);
    try {
      await update_work_item_status(id, { status: statusData.status, comment: statusData.comment || null });
      showToast('Status updated', 'success');
      setShowStatusModal(false);
      loadData();
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = () => {
    if (!item) return;
    setFormData({
      title: item.title,
      description: item.description,
      status: item.status,
      priority: item.priority,
      due_date: item.due_date,
      category_id: item.category_id,
      assigned_to: item.assigned_to
    });
    setShowEditModal(true);
  };

  const openStatusModal = () => {
    if (!item) return;
    setStatusData({ status: item.status, comment: '' });
    setShowStatusModal(true);
  };

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
            Back
          </button>
        </div>
        <div className="card">
          <div className="card-body">
            <div className="skeleton" style={{ height: '24px', width: '200px', marginBottom: 'var(--spacing-lg)' }} />
            <div className="skeleton" style={{ height: '16px', width: '100%', marginBottom: 'var(--spacing-md)' }} />
            <div className="skeleton" style={{ height: '16px', width: '80%' }} />
          </div>
        </div>
      </div>
    );
  }

  if (error || !item) {
    return (
      <div>
        <div className="page-header">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
            Back
          </button>
        </div>
        <div className="card">
          <div className="card-body" style={{ color: 'var(--color-danger)' }}>
            {error || 'Work item not found'}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 5 12 12 5" />
          </svg>
          Back
        </button>
        <div style={{ display: 'flex', gap: 'var(--spacing-sm)' }}>
          <button className="btn btn-secondary" onClick={openStatusModal}>Change Status</button>
          <button className="btn btn-secondary" onClick={openEditModal}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: 'var(--spacing-lg)' }}>
        <div className="card-header">
          <div>
            <span style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-sm)' }}>{item.item_number}</span>
            <h3 className="card-title" style={{ marginTop: 'var(--spacing-xs)' }}>{item.title}</h3>
          </div>
          <div style={{ display: 'flex', gap: 'var(--spacing-sm)' }}>
            <span className={`badge badge-${item.status}`}>{item.status.replace('_', ' ')}</span>
            <span className={`badge badge-${item.priority}`}>{item.priority}</span>
          </div>
        </div>
        <div className="card-body">
          {item.description && (
            <p style={{ marginBottom: 'var(--spacing-lg)', color: 'var(--color-text-secondary)' }}>{item.description}</p>
          )}
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Due Date</div>
              <div className="detail-value" style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-xs)' }}>
                {item.due_date ? new Date(item.due_date).toLocaleDateString() : '-'}
                {item.is_overdue && (
                  <svg className="overdue-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                )}
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Category</div>
              <div className="detail-value">{item.category_name || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Assigned To</div>
              <div className="detail-value">{item.assigned_to || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created</div>
              <div className="detail-value">{new Date(item.created_at).toLocaleString()}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Last Updated</div>
              <div className="detail-value">{new Date(item.updated_at).toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Status History</h3>
        </div>
        <div className="card-body">
          {item.status_history.length === 0 ? (
            <p style={{ color: 'var(--color-text-secondary)' }}>No status changes recorded.</p>
          ) : (
            <div className="history-timeline">
              {item.status_history.map(entry => (
                <div key={entry.id} className="history-item">
                  <div className="history-dot" />
                  <div className="history-content">
                    <div className="history-status">
                      {entry.previous_status ? (
                        <>
                          <span className={`badge badge-${entry.previous_status}`}>{entry.previous_status.replace('_', ' ')}</span>
                          <span style={{ margin: '0 var(--spacing-xs)' }}>→</span>
                        </>
                      ) : null}
                      <span className={`badge badge-${entry.new_status}`}>{entry.new_status.replace('_', ' ')}</span>
                    </div>
                    <div className="history-date">{new Date(entry.changed_at).toLocaleString()}</div>
                    {entry.comment && <div className="history-comment">{entry.comment}</div>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Work Item</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Title</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={formData.title || ''}
                    onChange={e => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={formData.description || ''}
                    onChange={e => setFormData(prev => ({ ...prev, description: e.target.value || null }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Priority</label>
                  <select
                    className="form-select"
                    required
                    value={formData.priority || 'medium'}
                    onChange={e => setFormData(prev => ({ ...prev, priority: e.target.value as Priority }))}
                  >
                    {PRIORITY_OPTIONS.map(p => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={formData.status || 'pending'}
                    onChange={e => setFormData(prev => ({ ...prev, status: e.target.value as Status }))}
                  >
                    {STATUS_OPTIONS.map(s => (
                      <option key={s} value={s}>{s.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={formData.due_date || ''}
                    onChange={e => setFormData(prev => ({ ...prev, due_date: e.target.value || null }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select
                    className="form-select"
                    value={formData.category_id || ''}
                    onChange={e => setFormData(prev => ({ ...prev, category_id: e.target.value || null }))}
                  >
                    <option value="">No Category</option>
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Assigned To</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.assigned_to || ''}
                    onChange={e => setFormData(prev => ({ ...prev, assigned_to: e.target.value || null }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : 'Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showStatusModal && (
        <div className="modal-overlay" onClick={() => setShowStatusModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Update Status</h3>
              <button className="modal-close" onClick={() => setShowStatusModal(false)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
            <form onSubmit={handleStatusSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">New Status</label>
                  <select
                    className="form-select"
                    required
                    value={statusData.status}
                    onChange={e => setStatusData(prev => ({ ...prev, status: e.target.value as Status }))}
                  >
                    {STATUS_OPTIONS.map(s => (
                      <option key={s} value={s}>{s.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Comment</label>
                  <textarea
                    className="form-textarea"
                    value={statusData.comment}
                    onChange={e => setStatusData(prev => ({ ...prev, comment: e.target.value }))}
                    placeholder="Optional comment about this status change..."
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowStatusModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Updating...' : 'Update Status'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && (
        <div className="toast-container">
          <div className={`toast toast-${toast.type}`}>{toast.message}</div>
        </div>
      )}
    </div>
  );
};

export default WorkItemDetailPage;
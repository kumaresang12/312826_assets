import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_work_item, update_work_item, update_work_item_status, delete_work_item, get_categories } from '../api-client';
import type { WorkItemResponse, WorkItemUpdate, CategoryResponse, Status, Priority } from '../types';
import { STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
export default function WorkItemDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<WorkItemResponse | null>(null);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [formData, setFormData] = useState<WorkItemUpdate>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [statusDropdownOpen, setStatusDropdownOpen] = useState(false);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const [itemRes, catsRes] = await Promise.all([get_work_item(id), get_categories()]);
        setItem(itemRes);
        setCategories(catsRes);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const handleDelete = async () => {
    if (!id || !window.confirm('Delete this work item?')) return;
    try {
      await delete_work_item(id);
      showToast('Work item deleted', 'success');
      navigate('/');
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleStatusChange = async (status: Status) => {
    if (!id) return;
    setStatusDropdownOpen(false);
    try {
      const updated = await update_work_item_status(id, { status });
      setItem(updated);
      showToast('Status updated', 'success');
    } catch (e) { showToast((e as Error).message, 'error'); }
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
    });
    setFormError(null);
    setEditModalOpen(true);
  };
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    if (!formData.title?.trim()) { setFormError('Title is required'); return; }
    setSubmitting(true);
    setFormError(null);
    try {
      const updated = await update_work_item(id, formData);
      setItem(updated);
      setEditModalOpen(false);
      showToast('Work item updated', 'success');
    } catch (err) { setFormError((err as Error).message); }
    finally { setSubmitting(false); }
  };
  const formatDateTime = (dateStr: string | null) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleString();
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="card"><p style={{ color: 'var(--color-danger)' }}>{error}</p><button className="btn btn-primary" onClick={() => navigate('/')}>Back to list</button></div>;
  if (!item) return <div className="card"><p>Work item not found</p><button className="btn btn-primary" onClick={() => navigate('/')}>Back to list</button></div>;
  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary" onClick={() => navigate(-1)} style={{ marginBottom: 'var(--spacing-sm)' }}>← Back</button>
          <h1 className="detail-title">{item.title}</h1>
        </div>
        <div className="detail-actions">
          <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="detail-meta">
        <div className="status-dropdown">
          <button className="status-dropdown-btn" onClick={() => setStatusDropdownOpen(!statusDropdownOpen)}>
            <span className={`pill pill-${item.status}`}>{item.status.replace('_', ' ')}</span>
          </button>
          {statusDropdownOpen && (
            <div className="status-dropdown-menu">
              {STATUS_OPTIONS.map(s => (
                <button key={s} className="status-dropdown-item" onClick={() => handleStatusChange(s)}>{s.replace('_', ' ')}</button>
              ))}
            </div>
          )}
        </div>
        <span className={`pill pill-${item.priority}`}>{item.priority}</span>
        {item.is_overdue && <span className="pill pill-overdue">Overdue</span>}
        {item.category && (
          <span className="category-chip" style={{ background: `${item.category.color}20` }}>
            <span className="category-dot" style={{ background: item.category.color }}></span>
            {item.category.name}
          </span>
        )}
      </div>
      <div className="card">
        <div className="detail-section">
          <div className="detail-label">Description</div>
          <div className="detail-value">{item.description || 'No description'}</div>
        </div>
        <div className="detail-section">
          <div className="detail-label">Due Date</div>
          <div className="detail-value">{formatDateTime(item.due_date)}</div>
        </div>
        <div className="detail-section">
          <div className="detail-label">Created</div>
          <div className="detail-value">{formatDateTime(item.created_at)}</div>
        </div>
        <div className="detail-section">
          <div className="detail-label">Last Updated</div>
          <div className="detail-value">{formatDateTime(item.updated_at)}</div>
        </div>
      </div>
      {editModalOpen && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Work Item</h2>
              <button className="modal-close" onClick={() => setEditModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                {formError && <p className="form-error" style={{ marginBottom: 'var(--spacing-md)' }}>{formError}</p>}
                <div className="form-group">
                  <label className="form-label">Title <span className="form-required">*</span></label>
                  <input type="text" className="input" maxLength={100} value={formData.title || ''} onChange={(e) => setFormData({ ...formData, title: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="textarea" maxLength={1000} value={formData.description || ''} onChange={(e) => setFormData({ ...formData, description: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="select" value={formData.status || ''} onChange={(e) => setFormData({ ...formData, status: e.target.value as Status })}>
                    {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="select" value={formData.priority || ''} onChange={(e) => setFormData({ ...formData, priority: e.target.value as Priority })}>
                    {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input type="datetime-local" className="input" value={formData.due_date ? formData.due_date.slice(0, 16) : ''} onChange={(e) => setFormData({ ...formData, due_date: e.target.value ? new Date(e.target.value).toISOString() : null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select className="select" value={formData.category_id || ''} onChange={(e) => setFormData({ ...formData, category_id: e.target.value || null })}>
                    <option value="">No category</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}
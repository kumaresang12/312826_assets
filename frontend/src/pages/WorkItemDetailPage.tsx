import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_work_item, update_work_item, delete_work_item, update_work_item_status, get_categories } from '../api-client';
import type { WorkItemResponse, WorkItemUpdate, CategoryResponse, Status, Priority } from '../types';
import { STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
export default function WorkItemDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<WorkItemResponse | null>(null);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<WorkItemUpdate>({});
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const [data, cats] = await Promise.all([get_work_item(id), get_categories()]);
        setItem(data);
        setCategories(cats);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const handleEdit = () => {
    if (!item) return;
    setForm({
      title: item.title,
      description: item.description,
      status: item.status,
      priority: item.priority,
      due_date: item.due_date,
      category_id: item.category_id,
    });
    setShowModal(true);
  };
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !form.title?.trim()) return;
    setSaving(true);
    try {
      const updated = await update_work_item(id, form);
      setItem(updated);
      setShowModal(false);
      showToast('Work item updated');
    } catch (err) {
      showToast((err as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async () => {
    if (!id || !window.confirm('Delete this work item?')) return;
    try {
      await delete_work_item(id);
      showToast('Work item deleted');
      navigate('/');
    } catch (err) {
      showToast((err as Error).message);
    }
  };
  const handleStatusChange = async (status: Status) => {
    if (!id) return;
    try {
      const updated = await update_work_item_status(id, { status });
      setItem(updated);
      showToast('Status updated');
    } catch (err) {
      showToast((err as Error).message);
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return (
    <div className="empty-state">
      <div className="empty-state-title">Error</div>
      <div className="empty-state-desc">{error}</div>
      <button className="btn btn-primary" onClick={() => navigate('/')}>Back to list</button>
    </div>
  );
  if (!item) return null;
  return (
    <div>
      <div className="detail-header">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
        <h1 className="detail-title">{item.title}</h1>
        <button className="btn btn-primary" onClick={handleEdit}>Edit</button>
        <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-field">
            <div className="detail-label">Status</div>
            <div className="detail-value">
              <select
                className="select"
                value={item.status}
                onChange={e => handleStatusChange(e.target.value as Status)}
                style={{ maxWidth: '200px' }}
              >
                {STATUS_OPTIONS.map(s => (
                  <option key={s} value={s}>{s.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Priority</div>
            <div className="detail-value">
              <span className={`pill pill-${item.priority}`}>{item.priority}</span>
            </div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Category</div>
            <div className="detail-value">
              {item.category ? (
                <span className="category-chip" style={{ background: item.category.color + '20', color: item.category.color }}>
                  <span className="category-dot" style={{ background: item.category.color }} />
                  {item.category.name}
                </span>
              ) : '—'}
            </div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Due Date</div>
            <div className="detail-value" style={{ color: item.is_overdue ? 'var(--color-danger)' : undefined }}>
              {item.due_date ? new Date(item.due_date).toLocaleString() : '—'}
              {item.is_overdue && <span className="pill pill-overdue" style={{ marginLeft: '8px' }}>Overdue</span>}
            </div>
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
          <div className="detail-field" style={{ marginTop: 'var(--spacing-lg)' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value" style={{ whiteSpace: 'pre-wrap' }}>{item.description}</div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Work Item</h2>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Title</label>
                  <input
                    type="text"
                    className="input"
                    value={form.title || ''}
                    onChange={e => setForm({ ...form, title: e.target.value })}
                    maxLength={100}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="textarea"
                    value={form.description || ''}
                    onChange={e => setForm({ ...form, description: e.target.value || null })}
                    maxLength={1000}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="select"
                    value={form.status}
                    onChange={e => setForm({ ...form, status: e.target.value as Status })}
                  >
                    {STATUS_OPTIONS.map(s => (
                      <option key={s} value={s}>{s.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select
                    className="select"
                    value={form.priority}
                    onChange={e => setForm({ ...form, priority: e.target.value as Priority })}
                  >
                    {PRIORITY_OPTIONS.map(p => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input
                    type="datetime-local"
                    className="input"
                    value={form.due_date ? form.due_date.slice(0, 16) : ''}
                    onChange={e => setForm({ ...form, due_date: e.target.value ? new Date(e.target.value).toISOString() : null })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select
                    className="select"
                    value={form.category_id || ''}
                    onChange={e => setForm({ ...form, category_id: e.target.value || null })}
                  >
                    <option value="">None</option>
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving || !form.title?.trim()}>
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
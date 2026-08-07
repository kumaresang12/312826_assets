import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_category, get_category_analytics, update_category } from '../api-client';
import type { CategoryResponse, CategoryAnalyticsResponse, CategoryUpdateRequest } from '../types';
export default function AnalyticsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [category, setCategory] = useState<CategoryResponse | null>(null);
  const [analytics, setAnalytics] = useState<CategoryAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<CategoryUpdateRequest>({ name: '', description: '', is_active: true });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [cat, anal] = await Promise.all([get_category(id), get_category_analytics(id)]);
      setCategory(cat);
      setAnalytics(anal);
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    }
    setLoading(false);
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const formatCurrency = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
  const openEdit = () => {
    if (!category) return;
    setForm({ name: category.name, description: category.description, is_active: category.is_active });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      await update_category(id, form);
      setToast({ type: 'success', message: 'Category updated' });
      setShowModal(false);
      loadData();
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    }
    setSaving(false);
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!category || !analytics) return <div className="empty-state"><p>Category not found</p></div>;
  return (
    <div>
      <div className="topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">{category.name}</h1>
          <span className={`pill ${category.is_active ? 'pill-green' : 'pill-gray'}`}>{category.is_active ? 'Active' : 'Inactive'}</span>
        </div>
        <button className="btn btn-primary" onClick={openEdit}>Edit</button>
      </div>
      <div className="card">
        <div className="card-title">Description</div>
        <p style={{ color: 'var(--text-muted)' }}>{category.description || 'No description'}</p>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Expenses</div>
          <div className="stat-value">{analytics.total_expenses}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Amount</div>
          <div className="stat-value">{formatCurrency(analytics.total_amount)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Average Amount</div>
          <div className="stat-value">{formatCurrency(analytics.average_amount)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Approved</div>
          <div className="stat-value" style={{ color: 'var(--success)' }}>{analytics.approved_count}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Rejected</div>
          <div className="stat-value" style={{ color: 'var(--danger)' }}>{analytics.rejected_count}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Pending</div>
          <div className="stat-value" style={{ color: 'var(--warning)' }}>{analytics.pending_count}</div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Category</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input type="text" className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <input type="checkbox" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} />
                    Active
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type === 'error' ? 'toast-error' : 'toast-success'}`}>{toast.message}</div>}
    </div>
  );
}
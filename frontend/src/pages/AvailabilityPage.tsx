import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_menu_item, update_menu_item, delete_menu_item, list_categories } from '../api-client';
import type { MenuItemResponse, MenuItemUpdateRequest, CategoryResponse } from '../types';
export default function MenuItemDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<MenuItemResponse | null>(null);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [editModal, setEditModal] = useState(false);
  const [form, setForm] = useState<MenuItemUpdateRequest>({});
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [itemData, catData] = await Promise.all([get_menu_item(id), list_categories()]);
        setItem(itemData);
        setCategories(catData.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const openEdit = () => {
    if (!item) return;
    setForm({ name: item.name, description: item.description, price: item.price, category_id: item.category_id, prep_time_minutes: item.prep_time_minutes, is_available: item.is_available, is_vegetarian: item.is_vegetarian, is_bestseller: item.is_bestseller, image_url: item.image_url });
    setEditModal(true);
  };
  const handleSave = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_menu_item(id, form);
      setItem(updated);
      setToast('Menu item updated');
      setEditModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async () => {
    if (!id || !item) return;
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    try {
      await delete_menu_item(id);
      setToast('Menu item deleted');
      navigate('/menu');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (error) return <div className="empty-state">Error: {error}</div>;
  if (!item) return null;
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate('/menu')}>← Back</button>
          <h1 className="page-title">{item.name}</h1>
          {item.is_vegetarian && <span className="badge-veg" title="Vegetarian">🌱</span>}
          {item.is_bestseller && <span className="badge-bestseller" title="Bestseller">⭐</span>}
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={openEdit}>Edit</button>
          <button className="btn btn-secondary" onClick={handleDelete} style={{ color: 'var(--color-error)' }}>Delete</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Price</div>
            <div className="detail-value">CHF {item.price.toFixed(2)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Category</div>
            <div className="detail-value">{item.category_name}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Prep Time</div>
            <div className="detail-value">{item.prep_time_minutes} minutes</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Availability</div>
            <div className="detail-value" style={{ color: item.is_available ? 'var(--color-success)' : 'var(--color-error)' }}>
              {item.is_available ? 'Available' : 'Unavailable'}
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Vegetarian</div>
            <div className="detail-value">{item.is_vegetarian ? 'Yes' : 'No'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Bestseller</div>
            <div className="detail-value">{item.is_bestseller ? 'Yes' : 'No'}</div>
          </div>
          <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value">{item.description || '—'}</div>
          </div>
          {item.image_url && (
            <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
              <div className="detail-label">Image</div>
              <img src={item.image_url} alt={item.name} style={{ maxWidth: '300px', borderRadius: 'var(--radius-md)', marginTop: '0.5rem' }} />
            </div>
          )}
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(item.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{new Date(item.updated_at).toLocaleString()}</div>
          </div>
        </div>
      </div>
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Menu Item</h2>
              <button className="modal-close" onClick={() => setEditModal(false)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label">Name *</label>
              <input className="form-input" value={form.name || ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" rows={2} value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value || null }))} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Price (CHF) *</label>
                <input type="number" step="0.01" min="0.01" className="form-input" value={form.price || 0} onChange={e => setForm(f => ({ ...f, price: parseFloat(e.target.value) || 0 }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Prep Time (min) *</label>
                <input type="number" min="1" max="120" className="form-input" value={form.prep_time_minutes || 15} onChange={e => setForm(f => ({ ...f, prep_time_minutes: parseInt(e.target.value) || 15 }))} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Category *</label>
              <select className="form-select" value={form.category_id || ''} onChange={e => setForm(f => ({ ...f, category_id: e.target.value }))}>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Image URL</label>
              <input className="form-input" value={form.image_url || ''} onChange={e => setForm(f => ({ ...f, image_url: e.target.value || null }))} />
            </div>
            <div style={{ display: 'flex', gap: '1.5rem', marginTop: '0.5rem' }}>
              <label className="form-checkbox">
                <input type="checkbox" checked={form.is_available ?? true} onChange={e => setForm(f => ({ ...f, is_available: e.target.checked }))} />
                Available
              </label>
              <label className="form-checkbox">
                <input type="checkbox" checked={form.is_vegetarian ?? false} onChange={e => setForm(f => ({ ...f, is_vegetarian: e.target.checked }))} />
                Vegetarian
              </label>
              <label className="form-checkbox">
                <input type="checkbox" checked={form.is_bestseller ?? false} onChange={e => setForm(f => ({ ...f, is_bestseller: e.target.checked }))} />
                Bestseller
              </label>
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={!form.name || saving} onClick={handleSave}>
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_marketplace_item, update_marketplace_item, delete_marketplace_item, toggle_marketplace_favorite } from '../api-client';
import type { MarketplaceItem, MarketplaceItemUpdate } from '../types';
const MarketplaceDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<MarketplaceItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<MarketplaceItemUpdate>({});
  useEffect(() => {
    if (!id) return;
    get_marketplace_item(id).then(setItem).finally(() => setLoading(false));
  }, [id]);
  const handleEdit = () => {
    if (item) setForm({ name: item.name, category: item.category, description: item.description || '', tags: item.tags, icon_url: item.icon_url || '' });
    setEditing(true);
  };
  const handleSave = async () => {
    if (!id) return;
    const updated = await update_marketplace_item(id, form);
    setItem(updated);
    setEditing(false);
  };
  const handleDelete = async () => {
    if (!id || !window.confirm('Delete this item?')) return;
    await delete_marketplace_item(id);
    navigate('/marketplace');
  };
  const handleFavorite = async () => {
    if (!id || !item) return;
    const updated = await toggle_marketplace_favorite(id, { is_favorite: !item.is_favorite });
    setItem(updated);
  };
  if (loading) return <div className="loading-screen">Loading...</div>;
  if (!item) return <div className="error-state">Item not found</div>;
  return (
    <div>
      <button onClick={() => navigate('/marketplace')} style={{ marginBottom: '20px', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-primary)' }}>← Back to Marketplace</button>
      {editing ? (
        <div style={{ background: 'white', padding: '24px', borderRadius: '12px', border: '1px solid var(--color-text-secondary)' }}>
          <input value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Name" className="search-input" style={{ marginBottom: '12px', paddingLeft: '16px' }} />
          <input value={form.category || ''} onChange={e => setForm({ ...form, category: e.target.value })} placeholder="Category" className="search-input" style={{ marginBottom: '12px', paddingLeft: '16px' }} />
          <textarea value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Description" style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--color-text-secondary)', marginBottom: '12px' }} />
          <div style={{ display: 'flex', gap: '12px' }}>
            <button onClick={handleSave} className="retry-btn">Save</button>
            <button onClick={() => setEditing(false)} style={{ padding: '8px 16px', background: 'white', border: '1px solid var(--color-text-secondary)', borderRadius: '8px', cursor: 'pointer' }}>Cancel</button>
          </div>
        </div>
      ) : (
        <div style={{ background: 'white', padding: '24px', borderRadius: '12px', border: '1px solid var(--color-text-secondary)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
            <h1 style={{ fontSize: '24px', fontWeight: 500 }}>{item.name}</h1>
            <button onClick={handleFavorite} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
              <svg width="24" height="24" viewBox="0 0 20 20" fill={item.is_favorite ? '#59C0B7' : 'none'} stroke="#59C0B7" strokeWidth="2">
                <path d="M10 3L12 7L16 8L13 11L14 16L10 14L6 16L7 11L4 8L8 7L10 3Z" />
              </svg>
            </button>
          </div>
          <div style={{ color: 'var(--color-primary)', marginBottom: '8px' }}>{item.category}</div>
          <div style={{ marginBottom: '16px' }}>{item.description}</div>
          {item.tags.length > 0 && (
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
              {item.tags.map(tag => <span key={tag} style={{ background: 'var(--color-warning)', padding: '4px 8px', borderRadius: '4px', fontSize: '12px' }}>{tag}</span>)}
            </div>
          )}
          <div style={{ display: 'flex', gap: '12px' }}>
            <button onClick={handleEdit} className="retry-btn">Edit</button>
            <button onClick={handleDelete} style={{ padding: '8px 16px', background: 'white', border: '1px solid var(--color-error)', color: 'var(--color-error)', borderRadius: '8px', cursor: 'pointer' }}>Delete</button>
          </div>
        </div>
      )}
    </div>
  );
};
export default MarketplaceDetailPage;
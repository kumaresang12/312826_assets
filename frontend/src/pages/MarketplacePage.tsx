import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_marketplace_items } from '../api-client';
import type { MarketplaceItem } from '../types';

export default function MarketplacePage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<MarketplaceItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_marketplace_items();
        setItems(data.items);
      } catch { /* ignore */ }
      finally { setLoading(false); }
    };
    load();
  }, []);

  if (loading) return <div className="page-loading">Loading marketplace...</div>;

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Marketplace</h1>
        <p className="page-subtitle">Browse templates, accelerators, and tools</p>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 16 }}>
        {items.map(item => (
          <div key={item.id} style={{ background: '#fff', border: '1px solid var(--color-text-secondary)', borderRadius: 12, padding: 16, cursor: 'pointer' }} onClick={() => navigate(`/marketplace/${item.id}`)}>
            <div style={{ fontWeight: 500, color: 'var(--color-secondary)', marginBottom: 8 }}>{item.name}</div>
            <div style={{ fontSize: 12, color: 'var(--color-primary)', marginBottom: 8 }}>{item.category}</div>
            <div style={{ fontSize: 13, color: 'var(--color-primary)' }}>{item.description}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
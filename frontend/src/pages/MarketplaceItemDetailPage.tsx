import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_marketplace_item } from '../api-client';
import type { MarketplaceItemDetailResponse } from '../types';

export default function MarketplaceItemDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<MarketplaceItemDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_marketplace_item(id);
        setItem(data);
      } catch { /* ignore */ }
      finally { setLoading(false); }
    };
    load();
  }, [id]);

  if (loading) return <div className="page-loading">Loading item...</div>;
  if (!item) return <div className="page-loading">Item not found</div>;

  return (
    <div className="page-container">
      <button onClick={() => navigate(-1)} style={{ marginBottom: 16, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-primary)' }}>← Back</button>
      <div className="page-header">
        <h1 className="page-title">{item.name}</h1>
        <p className="page-subtitle">{item.category}</p>
      </div>
      <div style={{ background: '#fff', border: '1px solid var(--color-text-secondary)', borderRadius: 12, padding: 20 }}>
        <div style={{ marginBottom: 12 }}>{item.long_description || item.description}</div>
        {item.features?.length > 0 && (
          <div style={{ marginBottom: 12 }}>
            <strong>Features:</strong>
            <ul>{item.features.map((f, i) => <li key={i}>{f}</li>)}</ul>
          </div>
        )}
        {item.documentation_url && (
          <a href={item.documentation_url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--color-surface)' }}>View Documentation →</a>
        )}
      </div>
    </div>
  );
}
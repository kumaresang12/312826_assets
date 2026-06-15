import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_marketplace_item } from '../api-client';
import type { MarketplaceItem } from '../types';
export default function MarketplaceDetailPage() {
  const { itemId } = useParams<{ itemId: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<MarketplaceItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!itemId) return;
    const load = async () => {
      setLoading(true);
      try {
        const data = await get_marketplace_item(itemId);
        setItem(data);
        setError(null);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [itemId]);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!item) return <div className="empty">Item not found.</div>;
  return (
    <div className="page">
      <div className="page-header">
        <h1>{item.name}</h1>
        <button onClick={() => navigate(-1)}>Back</button>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <p><strong>Category:</strong> {item.category}</p>
          <p><strong>Description:</strong> {item.description || 'No description'}</p>
        </div>
      </div>
    </div>
  );
}
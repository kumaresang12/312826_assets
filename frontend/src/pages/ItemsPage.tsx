import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { list_marketplace_items, get_marketplace_item } from '../api-client';
import type { MarketplaceItemResponse, MarketplaceItemListParams } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function ItemsPage() {
  const { itemId } = useParams<{ itemId: string }>();
  const [items, setItems] = useState<MarketplaceItemResponse[]>([]);
  const [selectedItem, setSelectedItem] = useState<MarketplaceItemResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<MarketplaceItemListParams>({});
  const columns: Column<MarketplaceItemResponse>[] = [
    { key: 'id', header: 'ID' },
    { key: 'name', header: 'Name' },
    { key: 'description', header: 'Description' },
    { key: 'category', header: 'Category' },
    { key: 'price', header: 'Price' }
  ];
  useEffect(() => {
    if (itemId) {
      const loadItem = async () => {
        setLoading(true);
        try {
          const res = await get_marketplace_item(itemId);
          setSelectedItem(res);
        } catch (e) {
          setError((e as Error).message);
        } finally {
          setLoading(false);
        }
      };
      loadItem();
    } else {
      const loadItems = async () => {
        setLoading(true);
        try {
          const res = await list_marketplace_items(filters);
          setItems(res.items);
        } catch (e) {
          setError((e as Error).message);
        } finally {
          setLoading(false);
        }
      };
      loadItems();
    }
  }, [itemId, filters]);
  if (itemId && selectedItem) {
    return (
      <div className="page">
        <h1>Marketplace Item: {selectedItem.name}</h1>
        <div className="detail-card">
          <p><strong>ID:</strong> {selectedItem.id}</p>
          <p><strong>Category:</strong> {selectedItem.category}</p>
          <p><strong>Description:</strong> {selectedItem.description}</p>
          <p><strong>Price:</strong> {selectedItem.price}</p>
          <p><strong>Author:</strong> {selectedItem.author_id}</p>
        </div>
      </div>
    );
  }
  return (
    <div className="page">
      <h1>Marketplace</h1>
      <div className="filters">
        <input
          type="text"
          placeholder="Search"
          value={filters.search || ''}
          onChange={e => setFilters({ ...filters, search: e.target.value || undefined })}
        />
        <select value={filters.category || ''} onChange={e => setFilters({ ...filters, category: (e.target.value || undefined) as 'template' | 'integration' | 'tool' | 'service' | undefined })}>
          <option value="">All Categories</option>
          <option value="template">Template</option>
          <option value="integration">Integration</option>
          <option value="tool">Tool</option>
          <option value="service">Service</option>
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? <div className="loading">Loading...</div> : (
        items.length === 0 ? <div className="empty">No items found.</div> : <DataTable data={items} columns={columns} />
      )}
    </div>
  );
}
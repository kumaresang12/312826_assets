import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_marketplace_items } from '../api-client';
import type { MarketplaceItem, MarketplaceItemListParams, MarketplaceCategory } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function MarketplacePage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<MarketplaceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<MarketplaceItemListParams>({ page: 1, page_size: 20 });
  const [totalPages, setTotalPages] = useState(1);
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await list_marketplace_items(filters);
        setItems(res.items);
        setTotalPages(res.total_pages || 1);
        setError(null);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [filters]);
  const columns: Column<MarketplaceItem>[] = [
    { key: 'name', header: 'Name' },
    { key: 'category', header: 'Category' },
    { key: 'description', header: 'Description' },
  ];
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  return (
    <div className="page">
      <div className="page-header">
        <h1>Marketplace</h1>
      </div>
      <div className="filters">
        <input placeholder="Search..." value={filters.search || ''} onChange={(e) => setFilters({ ...filters, search: e.target.value || undefined, page: 1 })} />
        <select value={filters.category || ''} onChange={(e) => setFilters({ ...filters, category: (e.target.value || undefined) as MarketplaceCategory | undefined, page: 1 })}>
          <option value="">All Categories</option>
          <option value="template">Template</option>
          <option value="integration">Integration</option>
          <option value="plugin">Plugin</option>
          <option value="service">Service</option>
        </select>
      </div>
      {items.length === 0 ? (
        <div className="empty">No marketplace items found.</div>
      ) : (
        <>
          <DataTable<MarketplaceItem> data={items} columns={columns} keyField="id" onRowClick={(row) => navigate(`/marketplace/${row.id}`)} />
          <div className="pagination">
            <button disabled={(filters.page || 1) <= 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
            <span>Page {filters.page || 1} of {totalPages}</span>
            <button disabled={(filters.page || 1) >= totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
          </div>
        </>
      )}
    </div>
  );
}
import { useState, useEffect } from 'react';
import { list_marketplace_items, create_marketplace_item, update_marketplace_item, delete_marketplace_item } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { MarketplaceItemResponse, MarketplaceItemCreateRequest, MarketplaceItemListParams } from '../types';

export default function MarketplacePage() {
  const [items, setItems] = useState<MarketplaceItemResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<MarketplaceItemListParams>({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<MarketplaceItemResponse | null>(null);
  const [form, setForm] = useState<MarketplaceItemCreateRequest>({ name: '', description: '', category: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadItems();
  }, [filters, page]);

  const loadItems = async () => {
    setLoading(true);
    try {
      const res = await list_marketplace_items({ ...filters, page, page_size: 20 });
      setItems(res.items);
      setTotalPages(res.meta.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', description: '', category: '' });
    setShowModal(true);
  };

  const openEdit = (item: MarketplaceItemResponse) => {
    setEditItem(item);
    setForm({ name: item.name, description: item.description || '', category: item.category || '' });
    setShowModal(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (editItem) {
        await update_marketplace_item(editItem.id, form);
        setToast('Item updated');
      } else {
        await create_marketplace_item(form);
        setToast('Item created');
      }
      setShowModal(false);
      loadItems();
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };

  const handleDelete = async (item: MarketplaceItemResponse) => {
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    try {
      await delete_marketplace_item(item.id);
      setToast('Item deleted');
      loadItems();
    } catch (e) { setToast((e as Error).message); }
  };

  const columns: Column<MarketplaceItemResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'description', header: 'Description', render: v => v ? String(v).substring(0, 50) + '...' : '-' },
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div style={{ display: 'flex', gap: '8px' }}>
        <button className="btn btn-secondary btn-sm" onClick={e => { e.stopPropagation(); openEdit(r); }}>Edit</button>
        <button className="btn btn-danger btn-sm" onClick={e => { e.stopPropagation(); handleDelete(r); }}>Delete</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h2 className="page-header-title">Marketplace</h2>
        <button className="btn btn-primary" onClick={openCreate}>+ New Item</button>
      </div>
      <div className="filter-bar">
        <input className="filter-input" placeholder="Search..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value || undefined })} />
      </div>
      {loading ? (
        <div className="loading-spinner">Loading...</div>
      ) : items.length === 0 ? (
        <div className="empty-state">No items found.</div>
      ) : (
        <DataTable<MarketplaceItemResponse> data={items} columns={columns} />
      )}
      <div className="pagination">
        <button className="btn btn-secondary" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
        <span>Page {page} of {totalPages}</span>
        <button className="btn btn-secondary" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editItem ? 'Edit Item' : 'New Item'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Category *</label>
                <input className="form-input" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving || !form.name || !form.category}>
                {saving ? 'Saving...' : editItem ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}<button className="toast-close" onClick={() => setToast(null)}>×</button></div>}
    </div>
  );
}
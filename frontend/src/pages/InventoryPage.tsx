import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { get_inventory, update_inventory } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { InventoryResponse, InventoryUpdate, InventoryListParams } from '../types';
export default function InventoryPage() {
  const [searchParams] = useSearchParams();
  const [inventory, setInventory] = useState<InventoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<InventoryListParams>({ low_stock: searchParams.get('low_stock') === 'true' || undefined });
  const [showEdit, setShowEdit] = useState(false);
  const [editItem, setEditItem] = useState<InventoryResponse | null>(null);
  const [form, setForm] = useState<InventoryUpdate>({});
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (p: InventoryListParams) => {
    setLoading(true);
    try {
      const data = await get_inventory({ ...p, page, page_size: 20 });
      setInventory(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters, page]);
  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => { setPage(1); setFilters((f) => ({ ...f, search: val || undefined })); }, 300));
  };
  const handleLocation = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => { setPage(1); setFilters((f) => ({ ...f, location: val || undefined })); }, 300));
  };
  const openEdit = (item: InventoryResponse) => {
    setEditItem(item);
    setForm({ total_quantity: item.total_quantity, safety_stock: item.safety_stock, reorder_point: item.reorder_point });
    setShowEdit(true);
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      const updated = await update_inventory(editItem.id, form);
      setInventory((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
      setShowEdit(false);
      setToast('Inventory updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<InventoryResponse>[] = [
    { key: 'sku', header: 'SKU' },
    { key: 'product_name', header: 'Product' },
    { key: 'location', header: 'Location' },
    { key: 'total_quantity', header: 'Total Qty' },
    { key: 'reserved_quantity', header: 'Reserved' },
    { key: 'available_quantity', header: 'Available' },
    { key: 'is_low_stock', header: 'Status', render: (v) => v ? <span className="low-stock-badge">⚠️ Low Stock</span> : <span style={{ color: 'var(--success)' }}>✓ OK</span> },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Inventory</h1>
        <button className="refresh-btn" onClick={() => loadData(filters)}>🔄</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search SKU</label>
          <input className="filter-input" placeholder="SKU..." onChange={(e) => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Location</label>
          <input className="filter-input" placeholder="Location..." onChange={(e) => handleLocation(e.target.value)} />
        </div>
        <div className="filter-checkbox">
          <input type="checkbox" id="lowStock" checked={filters.low_stock === true} onChange={(e) => { setPage(1); setFilters((f) => ({ ...f, low_stock: e.target.checked || undefined })); }} />
          <label htmlFor="lowStock">Low Stock Only</label>
        </div>
      </div>
      <DataTable
        data={inventory}
        columns={columns}
        loading={loading}
        emptyMessage="No inventory records found"
        actions={(item) => (
          <button className="action-btn" title="Edit" onClick={() => openEdit(item)}>✏️</button>
        )}
      />
      <div className="pagination">
        <div className="pagination-info">Showing {inventory.length} of {total} records</div>
        <div className="pagination-buttons">
          <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span style={{ padding: '0.5rem' }}>Page {page} of {totalPages}</span>
          <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      </div>
      {showEdit && editItem && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Update Inventory - {editItem.sku}</h3>
              <button className="modal-close" onClick={() => setShowEdit(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Total Quantity</label>
                <input className="form-input" type="number" min="0" value={form.total_quantity ?? 0} onChange={(e) => setForm({ ...form, total_quantity: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Safety Stock</label>
                <input className="form-input" type="number" min="0" value={form.safety_stock ?? 0} onChange={(e) => setForm({ ...form, safety_stock: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Reorder Point</label>
                <input className="form-input" type="number" min="0" value={form.reorder_point ?? 0} onChange={(e) => setForm({ ...form, reorder_point: Number(e.target.value) })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}
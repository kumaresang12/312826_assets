import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_products, create_product, update_product, delete_product } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ProductResponse, ProductCreate, ProductUpdate, ProductListParams } from '../types';
import { PRODUCT_STATUS_OPTIONS } from '../types';
const formatCurrency = (val: number) => `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const getStatusClass = (status: string): string => {
  const map: Record<string, string> = { ACTIVE: 'status-green', INACTIVE: 'status-gray', OUT_OF_STOCK: 'status-red' };
  return map[status] || 'status-gray';
};
export default function ProductsPage() {
  const navigate = useNavigate();
  const [products, setProducts] = useState<ProductResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<ProductListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editProduct, setEditProduct] = useState<ProductResponse | null>(null);
  const [form, setForm] = useState<ProductCreate>({ sku: '', name: '', price: 0, status: 'ACTIVE' });
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (p: ProductListParams) => {
    setLoading(true);
    try {
      const data = await get_products({ ...p, page, page_size: 20 });
      setProducts(data.items);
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
  const handleCategory = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => { setPage(1); setFilters((f) => ({ ...f, category: val || undefined })); }, 300));
  };
  const handleCreate = () => {
    setEditProduct(null);
    setForm({ sku: '', name: '', price: 0, status: 'ACTIVE' });
    setShowModal(true);
  };
  const handleEdit = (p: ProductResponse) => {
    setEditProduct(p);
    setForm({ sku: p.sku, name: p.name, description: p.description || '', category: p.category || '', price: p.price, status: p.status });
    setShowModal(true);
  };
  const handleDelete = async (p: ProductResponse) => {
    if (!window.confirm(`Delete product "${p.name}"?`)) return;
    try {
      await delete_product(p.id);
      setProducts((prev) => prev.filter((x) => x.id !== p.id));
      setToast('Product deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleSubmit = async () => {
    try {
      if (editProduct) {
        const upd: ProductUpdate = { name: form.name, description: form.description, category: form.category, price: form.price, status: form.status };
        const updated = await update_product(editProduct.id, upd);
        setProducts((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
        setToast('Product updated');
      } else {
        const created = await create_product(form);
        setProducts((prev) => [created, ...prev]);
        setToast('Product created');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<ProductResponse>[] = [
    { key: 'sku', header: 'SKU' },
    { key: 'name', header: 'Name' },
    { key: 'category', header: 'Category', render: (v) => (v as string) || '-' },
    { key: 'price', header: 'Price', render: (v) => formatCurrency(v as number) },
    { key: 'status', header: 'Status', render: (v) => <span className={`status-pill ${getStatusClass(v as string)}`}>{v as string}</span> },
    { key: 'available_quantity', header: 'Available' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Products</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="refresh-btn" onClick={() => loadData(filters)}>🔄</button>
          <button className="btn btn-primary" onClick={handleCreate}>+ Add Product</button>
        </div>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" placeholder="SKU or name..." onChange={(e) => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Category</label>
          <input className="filter-input" placeholder="Category..." onChange={(e) => handleCategory(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" onChange={(e) => { setPage(1); setFilters((f) => ({ ...f, status: e.target.value as ProductListParams['status'] || undefined })); }}>
            <option value="">All</option>
            {PRODUCT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Min Price</label>
          <input className="filter-input" type="number" min="0" onChange={(e) => { setPage(1); setFilters((f) => ({ ...f, min_price: e.target.value ? Number(e.target.value) : undefined })); }} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Max Price</label>
          <input className="filter-input" type="number" min="0" onChange={(e) => { setPage(1); setFilters((f) => ({ ...f, max_price: e.target.value ? Number(e.target.value) : undefined })); }} />
        </div>
      </div>
      <DataTable
        data={products}
        columns={columns}
        loading={loading}
        emptyMessage="No products found"
        onRowClick={(p) => navigate(`/products/${p.id}`)}
        actions={(p) => (
          <>
            <button className="action-btn" title="View" onClick={() => navigate(`/products/${p.id}`)}>👁️</button>
            <button className="action-btn" title="Edit" onClick={() => handleEdit(p)}>✏️</button>
            <button className="action-btn danger" title="Delete" onClick={() => handleDelete(p)}>🗑️</button>
          </>
        )}
      />
      <div className="pagination">
        <div className="pagination-info">Showing {products.length} of {total} products</div>
        <div className="pagination-buttons">
          <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span style={{ padding: '0.5rem' }}>Page {page} of {totalPages}</span>
          <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editProduct ? 'Edit Product' : 'Add Product'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              {!editProduct && (
                <div className="form-group">
                  <label className="form-label required">SKU</label>
                  <input className="form-input" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} />
                </div>
              )}
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Category</label>
                <input className="form-input" value={form.category || ''} onChange={(e) => setForm({ ...form, category: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Price</label>
                <input className="form-input" type="number" min="0" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ProductCreate['status'] })}>
                  {PRODUCT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editProduct ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}
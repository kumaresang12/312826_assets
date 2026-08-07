import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_products, create_product, update_product, delete_product } from '../api-client';
import type { Product, ProductCreate, ProductUpdate, ProductListParams, ProductCategory, ProductStatus } from '../types';
import { PRODUCT_CATEGORY_OPTIONS, PRODUCT_STATUS_OPTIONS } from '../types';
export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [filters, setFilters] = useState<ProductListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [toast, setToast] = useState<{ message: string; error?: boolean } | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [formData, setFormData] = useState<ProductCreate>({
    sku: '',
    name: '',
    description: '',
    price: 0,
    stock_quantity: 0,
    category: 'electronics',
    status: 'active'
  });
  const loadProducts = async (params: ProductListParams) => {
    setLoading(true);
    try {
      const res = await list_products(params);
      setProducts(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, true);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadProducts(filters);
  }, [filters]);
  const showToast = (message: string, error = false) => {
    setToast({ message, error });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setSearchDebounce(timeout);
  };
  const handleCreate = async () => {
    try {
      await create_product(formData);
      showToast('Product created successfully');
      setShowModal(false);
      resetForm();
      loadProducts(filters);
    } catch (e) {
      showToast((e as Error).message, true);
    }
  };
  const handleUpdate = async () => {
    if (!editingProduct) return;
    const updateData: ProductUpdate = {
      name: formData.name,
      description: formData.description,
      price: formData.price,
      stock_quantity: formData.stock_quantity,
      category: formData.category,
      status: formData.status
    };
    try {
      await update_product(editingProduct.id, updateData);
      showToast('Product updated successfully');
      setShowModal(false);
      setEditingProduct(null);
      resetForm();
      loadProducts(filters);
    } catch (e) {
      showToast((e as Error).message, true);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return;
    try {
      await delete_product(id);
      showToast('Product deleted successfully');
      loadProducts(filters);
    } catch (e) {
      showToast((e as Error).message, true);
    }
  };
  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setFormData({
      sku: product.sku,
      name: product.name,
      description: product.description || '',
      price: product.price,
      stock_quantity: product.stock_quantity,
      category: product.category,
      status: product.status
    });
    setShowModal(true);
  };
  const resetForm = () => {
    setFormData({
      sku: '',
      name: '',
      description: '',
      price: 0,
      stock_quantity: 0,
      category: 'electronics',
      status: 'active'
    });
  };
  const getStatusPill = (status: ProductStatus) => {
    const classes: Record<ProductStatus, string> = {
      active: 'pill pill-green',
      inactive: 'pill pill-yellow',
      discontinued: 'pill pill-gray'
    };
    return <span className={classes[status]}>{status}</span>;
  };
  const columns: Column<Product>[] = [
    { key: 'sku', header: 'SKU' },
    { key: 'name', header: 'Name' },
    { key: 'category', header: 'Category', render: (v) => <span style={{ textTransform: 'capitalize' }}>{String(v)}</span> },
    { key: 'price', header: 'Price', render: (v) => `$${Number(v).toFixed(2)}` },
    { key: 'stock_quantity', header: 'Stock Quantity' },
    { key: 'status', header: 'Status', render: (_, row) => getStatusPill(row.status) },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="action-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="action-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Products</h1>
        <button className="btn btn-primary" onClick={() => { resetForm(); setEditingProduct(null); setShowModal(true); }}>
          + Add Product
        </button>
      </div>
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search by name or SKU..."
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.category || ''}
          onChange={(e) => setFilters(f => ({ ...f, category: e.target.value as ProductCategory || undefined, page: 1 }))}
        >
          <option value="">All Categories</option>
          {PRODUCT_CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters(f => ({ ...f, status: e.target.value as ProductStatus || undefined, page: 1 }))}
        >
          <option value="">All Statuses</option>
          {PRODUCT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable<Product>
          data={products}
          columns={columns}
          loading={loading}
          emptyMessage="No products found. Add your first product or adjust your filters."
        />
        {totalPages > 0 && (
          <div className="pagination">
            <span className="pagination-info">Showing {products.length} of {total} products</span>
            <div className="pagination-controls">
              <button
                className="btn btn-secondary btn-sm"
                disabled={page <= 1}
                onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}
              >
                Previous
              </button>
              <span style={{ padding: '0 0.5rem', fontSize: '0.875rem' }}>Page {page} of {totalPages}</span>
              <button
                className="btn btn-secondary btn-sm"
                disabled={page >= totalPages}
                onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingProduct ? 'Edit Product' : 'Add Product'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">SKU</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.sku}
                  onChange={(e) => setFormData(f => ({ ...f, sku: e.target.value }))}
                  disabled={!!editingProduct}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.name}
                  onChange={(e) => setFormData(f => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={formData.description || ''}
                  onChange={(e) => setFormData(f => ({ ...f, description: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Price</label>
                <input
                  type="number"
                  className="form-input"
                  min="0"
                  step="0.01"
                  value={formData.price}
                  onChange={(e) => setFormData(f => ({ ...f, price: parseFloat(e.target.value) || 0 }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Stock Quantity</label>
                <input
                  type="number"
                  className="form-input"
                  min="0"
                  value={formData.stock_quantity}
                  onChange={(e) => setFormData(f => ({ ...f, stock_quantity: parseInt(e.target.value) || 0 }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Category</label>
                <select
                  className="form-select"
                  value={formData.category}
                  onChange={(e) => setFormData(f => ({ ...f, category: e.target.value as ProductCategory }))}
                >
                  {PRODUCT_CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={formData.status}
                  onChange={(e) => setFormData(f => ({ ...f, status: e.target.value as ProductStatus }))}
                >
                  {PRODUCT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editingProduct ? handleUpdate : handleCreate}>
                {editingProduct ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.error ? 'error' : ''}`}>{toast.message}</div>}
    </div>
  );
}
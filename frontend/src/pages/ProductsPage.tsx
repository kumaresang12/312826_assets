import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { 
  ProductResponse, 
  ProductRequest, 
  ProductListParams, 
  ProductStatus,
  PRODUCT_STATUS_OPTIONS 
} from '../types';
import { 
  get_products, 
  create_product, 
  update_product, 
  delete_product 
} from '../api-client';

export default function ProductsPage() {
  const [products, setProducts] = useState<ProductResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ProductListParams>({});
  const [form, setForm] = useState<ProductRequest>({
    name: '',
    description: '',
    price: 0,
    category: '',
    sku: '',
    status: 'draft',
    seller_id: '',
    inventory_quantity: 0
  });
  const [statusDropdowns, setStatusDropdowns] = useState<Record<string, boolean>>({});

  const loadProducts = async (params: ProductListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_products(params);
      setProducts(response.items);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts(filters);
  }, [filters]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingProduct) {
        const updated = await update_product(editingProduct.id, form);
        setProducts(products.map(p => p.id === updated.id ? updated : p));
        setToast('Product updated successfully');
      } else {
        const created = await create_product(form);
        setProducts([...products, created]);
        setToast('Product created successfully');
      }
      setShowModal(false);
      setEditingProduct(null);
      setForm({
        name: '',
        description: '',
        price: 0,
        category: '',
        sku: '',
        status: 'draft',
        seller_id: '',
        inventory_quantity: 0
      });
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleEdit = (product: ProductResponse) => {
    setEditingProduct(product);
    setForm({
      name: product.name,
      description: product.description || '',
      price: product.price,
      category: product.category,
      sku: product.sku || '',
      status: product.status,
      seller_id: product.seller_id,
      inventory_quantity: product.inventory_quantity
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return;
    try {
      await delete_product(id);
      setProducts(products.filter(p => p.id !== id));
      setToast('Product deleted successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleStatusChange = async (product: ProductResponse, newStatus: ProductStatus) => {
    try {
      const updated = await update_product(product.id, { ...product, status: newStatus });
      setProducts(products.map(p => p.id === updated.id ? updated : p));
      setStatusDropdowns({});
      setToast('Status updated successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const columns: Column<ProductResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'category', header: 'Category' },
    { 
      key: 'price', 
      header: 'Price',
      render: (value) => `$${Number(value).toFixed(2)}`
    },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <div className="dropdown">
          <button
            className={`status-pill status-${value}`}
            onClick={() => setStatusDropdowns({ 
              ...statusDropdowns, 
              [row.id]: !statusDropdowns[row.id] 
            })}
          >
            {String(value)}
          </button>
          {statusDropdowns[row.id] && (
            <div className="dropdown-menu">
              {PRODUCT_STATUS_OPTIONS.map(status => (
                <button
                  key={status}
                  className="dropdown-item"
                  onClick={() => handleStatusChange(row, status)}
                >
                  {status}
                </button>
              ))}
            </div>
          )}
        </div>
      )
    },
    { key: 'seller_id', header: 'Seller ID' },
    { key: 'inventory_quantity', header: 'Inventory' },
    { key: 'sku', header: 'SKU' },
    { 
      key: 'created_at', 
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="table-actions">
          <button className="btn btn-sm btn-secondary" onClick={() => handleEdit(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-secondary" onClick={() => handleDelete(row.id)}>
            Delete
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Products</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          + Add Product
        </button>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search products..."
            value={filters.search || ''}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Category</label>
          <input
            type="text"
            className="form-input"
            placeholder="Category"
            value={filters.category || ''}
            onChange={(e) => setFilters({ ...filters, category: e.target.value })}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as ProductStatus || undefined })}
          >
            <option value="">All Statuses</option>
            {PRODUCT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Seller ID</label>
          <input
            type="text"
            className="form-input"
            placeholder="Seller ID"
            value={filters.seller_id || ''}
            onChange={(e) => setFilters({ ...filters, seller_id: e.target.value })}
          />
        </div>
      </div>

      <DataTable 
        data={products} 
        columns={columns} 
        loading={loading}
        emptyMessage="No products found"
      />

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingProduct ? 'Edit Product' : 'Create Product'}
              </h3>
              <button 
                className="modal-close"
                onClick={() => {
                  setShowModal(false);
                  setEditingProduct(null);
                }}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Price *</label>
                    <input
                      type="number"
                      step="0.01"
                      className="form-input"
                      required
                      value={form.price}
                      onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Category *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Seller ID *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={form.seller_id}
                      onChange={(e) => setForm({ ...form, seller_id: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">SKU</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.sku}
                      onChange={(e) => setForm({ ...form, sku: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Inventory Quantity *</label>
                    <input
                      type="number"
                      className="form-input"
                      required
                      value={form.inventory_quantity}
                      onChange={(e) => setForm({ ...form, inventory_quantity: Number(e.target.value) })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={form.status}
                      onChange={(e) => setForm({ ...form, status: e.target.value as ProductStatus })}
                    >
                      {PRODUCT_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowModal(false);
                    setEditingProduct(null);
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingProduct ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast toast-success">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}
    </div>
  );
}
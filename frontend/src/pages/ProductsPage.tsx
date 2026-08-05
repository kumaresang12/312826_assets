import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_products, create_product, update_product, delete_product } from '../api-client';
import type { ProductResponse, ProductCreate, ProductUpdate, ProductListParams } from '../types';
export default function ProductsPage() {
  const [products, setProducts] = useState<ProductResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<ProductListParams>({ search: '', is_active: undefined });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductResponse | null>(null);
  const [createForm, setCreateForm] = useState<ProductCreate>({ name: '', description: '', current_version: '', modules: [], is_active: true });
  const [editForm, setEditForm] = useState<ProductUpdate>({});
  const [modulesInput, setModulesInput] = useState('');
  const [editModulesInput, setEditModulesInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await list_products({ ...filters, page, page_size: 20 });
        setProducts(res.items);
        setTotalPages(res.total_pages);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [filters, page]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      const modules = modulesInput.split(',').map(m => m.trim()).filter(m => m);
      const newProduct = await create_product({ ...createForm, modules });
      setProducts(prev => [newProduct, ...prev]);
      setShowCreateModal(false);
      setCreateForm({ name: '', description: '', current_version: '', modules: [], is_active: true });
      setModulesInput('');
      showToast('Product created', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async () => {
    if (!editingProduct) return;
    setSubmitting(true);
    try {
      const modules = editModulesInput.split(',').map(m => m.trim()).filter(m => m);
      const updated = await update_product(editingProduct.id, { ...editForm, modules });
      setProducts(prev => prev.map(p => p.id === updated.id ? updated : p));
      setShowEditModal(false);
      showToast('Product updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (product: ProductResponse) => {
    if (!window.confirm(`Delete product ${product.name}?`)) return;
    try {
      await delete_product(product.id);
      setProducts(prev => prev.filter(p => p.id !== product.id));
      showToast('Product deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleToggleActive = async (product: ProductResponse) => {
    try {
      const updated = await update_product(product.id, { is_active: !product.is_active });
      setProducts(prev => prev.map(p => p.id === updated.id ? updated : p));
      showToast(`Product ${updated.is_active ? 'activated' : 'deactivated'}`, 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openEditModal = (product: ProductResponse) => {
    setEditingProduct(product);
    setEditForm({ name: product.name, description: product.description, current_version: product.current_version, is_active: product.is_active });
    setEditModulesInput(product.modules.join(', '));
    setShowEditModal(true);
  };
  const columns: Column<ProductResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'current_version', header: 'Version' },
    { key: 'modules', header: 'Modules', render: (_, row) => row.modules.length > 0 ? row.modules.slice(0, 3).join(', ') + (row.modules.length > 3 ? '...' : '') : '-' },
    { key: 'ticket_count', header: 'Tickets' },
    { key: 'is_active', header: 'Active', render: (_, row) => <button className={`toggle ${row.is_active ? 'active' : ''}`} onClick={() => handleToggleActive(row)} /> },
    { key: 'created_at', header: 'Created', render: (_, row) => new Date(row.created_at).toLocaleDateString() }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Products</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Product</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label>Search</label>
          <input type="text" placeholder="Search products..." value={filters.search || ''} onChange={e => { setFilters(f => ({ ...f, search: e.target.value })); setPage(1); }} />
        </div>
        <div className="filter-group">
          <label>Status</label>
          <select value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={e => { setFilters(f => ({ ...f, is_active: e.target.value === '' ? undefined : e.target.value === 'true' })); setPage(1); }}>
            <option value="">All</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </div>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="card">
        {loading ? <div className="loading">Loading products...</div> : (
          <DataTable data={products} columns={columns} keyField="id"
            actions={row => (
              <>
                <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
                <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
              </>
            )}
          />
        )}
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <span>Page {page} of {totalPages}</span>
            <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Product</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="form-group">
              <label>Name *</label>
              <input value={createForm.name} onChange={e => setCreateForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea value={createForm.description || ''} onChange={e => setCreateForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Current Version</label>
              <input value={createForm.current_version || ''} onChange={e => setCreateForm(f => ({ ...f, current_version: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Modules (comma-separated)</label>
              <input value={modulesInput} onChange={e => setModulesInput(e.target.value)} placeholder="Module1, Module2, Module3" />
            </div>
            <div className="form-group">
              <label><input type="checkbox" checked={createForm.is_active ?? true} onChange={e => setCreateForm(f => ({ ...f, is_active: e.target.checked }))} style={{ marginRight: '0.5rem' }} />Active</label>
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingProduct && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Product</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="form-group">
              <label>Name</label>
              <input value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Current Version</label>
              <input value={editForm.current_version || ''} onChange={e => setEditForm(f => ({ ...f, current_version: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Modules (comma-separated)</label>
              <input value={editModulesInput} onChange={e => setEditModulesInput(e.target.value)} />
            </div>
            <div className="form-group">
              <label><input type="checkbox" checked={editForm.is_active ?? true} onChange={e => setEditForm(f => ({ ...f, is_active: e.target.checked }))} style={{ marginRight: '0.5rem' }} />Active</label>
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}
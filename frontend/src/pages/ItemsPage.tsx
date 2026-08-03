import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_product, update_product, delete_product } from '../api-client';
import type { ProductResponse, ProductUpdate } from '../types';
import { PRODUCT_STATUS_OPTIONS } from '../types';
const formatCurrency = (val: number) => `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const getStatusClass = (status: string): string => {
  const map: Record<string, string> = { ACTIVE: 'status-green', INACTIVE: 'status-gray', OUT_OF_STOCK: 'status-red' };
  return map[status] || 'status-gray';
};
export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [product, setProduct] = useState<ProductResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [form, setForm] = useState<ProductUpdate>({});
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_product(id);
        setProduct(data);
      } catch (e) {
        setToast((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const openEdit = () => {
    if (!product) return;
    setForm({ name: product.name, description: product.description || '', category: product.category || '', price: product.price, status: product.status });
    setShowEdit(true);
  };
  const handleUpdate = async () => {
    if (!product) return;
    try {
      const updated = await update_product(product.id, form);
      setProduct(updated);
      setShowEdit(false);
      setToast('Product updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async () => {
    if (!product || !window.confirm(`Delete "${product.name}"?`)) return;
    try {
      await delete_product(product.id);
      setToast('Product deleted');
      navigate('/products');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (!product) return <div className="card">Product not found</div>;
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/products')} style={{ marginBottom: '0.5rem' }}>← Back</button>
          <h1 className="detail-title">{product.name}</h1>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={openEdit}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="card detail-section">
        <div className="section-title">Product Information</div>
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">SKU</div>
            <div className="detail-value">{product.sku}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value"><span className={`status-pill ${getStatusClass(product.status)}`}>{product.status}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Category</div>
            <div className="detail-value">{product.category || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Price</div>
            <div className="detail-value" style={{ fontSize: '1.25rem', fontWeight: 600 }}>{formatCurrency(product.price)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Available Quantity</div>
            <div className="detail-value">{product.available_quantity}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(product.created_at).toLocaleString()}</div>
          </div>
        </div>
        {product.description && (
          <div style={{ marginTop: '1rem' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value" style={{ marginTop: '0.5rem' }}>{product.description}</div>
          </div>
        )}
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Product</h3>
              <button className="modal-close" onClick={() => setShowEdit(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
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
                <input className="form-input" type="number" min="0" step="0.01" value={form.price ?? 0} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || ''} onChange={(e) => setForm({ ...form, status: e.target.value as ProductUpdate['status'] })}>
                  {PRODUCT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Save Changes</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}
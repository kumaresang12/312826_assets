import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_product, add_cart_item } from '../api-client';
import type { ProductResponse } from '../types';
import { BASE } from '../api-client';

export default function ItemsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [product, setProduct] = useState<ProductResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [mainImage, setMainImage] = useState(0);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const data = await get_product(id);
        setProduct(data);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const handleAddToCart = async () => {
    if (!product || product.stock_quantity === 0) return;
    setAdding(true);
    try {
      await add_cart_item({ product_id: product.id, quantity });
      setToast(`${product.name} added to cart`);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setAdding(false);
    }
  };

  const getStockStatus = (qty: number) => {
    if (qty === 0) return { text: 'Out of Stock', cls: 'pill pill-error' };
    if (qty <= 10) return { text: `Low Stock (${qty} left)`, cls: 'pill pill-warning' };
    return { text: 'In Stock', cls: 'pill pill-success' };
  };

  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (error || !product) return <div className="card"><div className="toast toast-error" style={{ position: 'static' }}>{error || 'Product not found'}</div></div>;

  const stock = getStockStatus(product.stock_quantity);

  return (
    <div>
      <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)} style={{ marginBottom: '1rem' }}>
        ← Back
      </button>
      <div className="card">
        <div style={{ display: 'grid', gridTemplateColumns: '400px 1fr', gap: '2rem' }}>
          <div>
            <img src={product.images[mainImage] || `${BASE}/placeholder.jpg`} alt={product.name}
              style={{ width: '100%', height: '400px', objectFit: 'cover', borderRadius: 'var(--radius)', background: 'var(--gray-100)' }} />
            {product.images.length > 1 && (
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
                {product.images.map((img, i) => (
                  <img key={i} src={img} alt={`${product.name} ${i + 1}`}
                    style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: 'var(--radius)',
                      border: mainImage === i ? '2px solid var(--primary)' : '2px solid transparent', cursor: 'pointer' }}
                    onClick={() => setMainImage(i)} />
                ))}
              </div>
            )}
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--gray-500)', marginBottom: '0.5rem' }}>{product.category_name}</div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 700, marginBottom: '0.5rem' }}>{product.name}</h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
              <span style={{ fontSize: '0.875rem' }}>⭐ {product.rating.toFixed(1)} ({product.review_count} reviews)</span>
              <span className={stock.cls}>{stock.text}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.75rem', marginBottom: '1.5rem' }}>
              <span style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--primary)' }}>${product.price.toFixed(2)}</span>
              {product.compare_at_price && (
                <span style={{ fontSize: '1.25rem', color: 'var(--gray-400)', textDecoration: 'line-through' }}>
                  ${product.compare_at_price.toFixed(2)}
                </span>
              )}
            </div>
            {product.description && (
              <div style={{ marginBottom: '1.5rem', color: 'var(--gray-600)', lineHeight: 1.7 }}>{product.description}</div>
            )}
            {product.sku && (
              <div style={{ fontSize: '0.875rem', color: 'var(--gray-500)', marginBottom: '1rem' }}>SKU: {product.sku}</div>
            )}
            {product.specifications && Object.keys(product.specifications).length > 0 && (
              <div style={{ marginBottom: '1.5rem' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.75rem' }}>Specifications</h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                  {Object.entries(product.specifications).map(([k, v]) => (
                    <div key={k} style={{ fontSize: '0.875rem' }}>
                      <span style={{ color: 'var(--gray-500)' }}>{k}:</span> {v}
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
              <div className="quantity-control">
                <button className="quantity-btn" onClick={() => setQuantity(Math.max(1, quantity - 1))} disabled={quantity <= 1}>-</button>
                <span className="quantity-value">{quantity}</span>
                <button className="quantity-btn" onClick={() => setQuantity(Math.min(product.stock_quantity, quantity + 1))}
                  disabled={quantity >= product.stock_quantity}>+</button>
              </div>
              <button className="btn btn-primary" onClick={handleAddToCart}
                disabled={product.stock_quantity === 0 || adding} style={{ flex: 1 }}>
                {adding ? 'Adding...' : product.stock_quantity === 0 ? 'Out of Stock' : 'Add to Cart'}
              </button>
            </div>
          </div>
        </div>
      </div>
      {toast && <div className="toast toast-success">{toast}</div>}
    </div>
  );
}
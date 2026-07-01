import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_product, add_cart_item } from '../api-client';
import type { ProductResponse, Size } from '../types';
import { SESSION_ID } from '../components/Layout';
import { BASE } from '../api-client';

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [product, setProduct] = useState<ProductResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedSize, setSelectedSize] = useState<Size | null>(null);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [mainImage, setMainImage] = useState('');
  const [adding, setAdding] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const res = await get_product(id);
        setProduct(res);
        setMainImage(res.image_url || '');
        if (res.sizes.length > 0) setSelectedSize(res.sizes[0]);
        if (res.colors.length > 0) setSelectedColor(res.colors[0]);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleAddToCart = async () => {
    if (!product) return;
    if (product.sizes.length > 0 && !selectedSize) {
      setToast('Please select a size');
      return;
    }
    if (product.colors.length > 0 && !selectedColor) {
      setToast('Please select a color');
      return;
    }
    setAdding(true);
    try {
      await add_cart_item({
        session_id: SESSION_ID,
        product_id: product.id,
        quantity,
        selected_size: selectedSize,
        selected_color: selectedColor
      });
      setToast('Added to cart!');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setAdding(false);
    }
  };

  const renderStars = (rating: number) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <span key={i} style={{ color: i <= rating ? '#f59e0b' : '#e2e8f0', fontSize: '20px' }}>★</span>
      );
    }
    return stars;
  };

  if (loading) {
    return <div className="loading"><div className="spinner"></div></div>;
  }

  if (!product) {
    return (
      <div className="empty-state">
        <h3>Product not found</h3>
        <button className="btn btn-primary" onClick={() => navigate('/products')}>
          Back to Products
        </button>
      </div>
    );
  }

  const allImages = [product.image_url, ...product.images].filter(Boolean);

  return (
    <div>
      <button
        className="btn btn-secondary"
        onClick={() => navigate('/products')}
        style={{ marginBottom: '20px' }}
      >
        ← Back to Products
      </button>
      <div className="product-detail">
        <div className="product-gallery">
          <img
            className="product-main-image"
            src={mainImage || `${BASE}/placeholder-product.jpg`}
            alt={product.name}
          />
          {allImages.length > 1 && (
            <div className="product-thumbnails">
              {allImages.map((img, idx) => (
                <img
                  key={idx}
                  className={`product-thumbnail ${mainImage === img ? 'active' : ''}`}
                  src={img || `${BASE}/placeholder-product.jpg`}
                  alt={`${product.name} ${idx + 1}`}
                  onClick={() => setMainImage(img)}
                />
              ))}
            </div>
          )}
        </div>
        <div className="product-info">
          <span className={`badge badge-${getCategoryColor(product.category)}`}>{product.category}</span>
          <h1>{product.name}</h1>
          <div className="rating">
            {renderStars(product.rating)}
            <span style={{ color: '#64748b' }}>({product.review_count} reviews)</span>
          </div>
          <div className="price">
            ${product.price.toFixed(2)}
            {product.original_price && (
              <span className="original">${product.original_price.toFixed(2)}</span>
            )}
          </div>
          <p className="description">{product.description}</p>
          <div style={{ marginBottom: '16px' }}>
            <span className={`badge ${product.stock_quantity > 0 ? 'badge-green' : 'badge-red'}`}>
              {product.stock_quantity > 0 ? `${product.stock_quantity} in stock` : 'Out of Stock'}
            </span>
          </div>
          {product.sizes.length > 0 && (
            <div>
              <label style={{ fontWeight: 600, marginBottom: '8px', display: 'block' }}>Size</label>
              <div className="size-options">
                {product.sizes.map(size => (
                  <div
                    key={size}
                    className={`size-option ${selectedSize === size ? 'active' : ''}`}
                    onClick={() => setSelectedSize(size)}
                  >
                    {size}
                  </div>
                ))}
              </div>
            </div>
          )}
          {product.colors.length > 0 && (
            <div>
              <label style={{ fontWeight: 600, marginBottom: '8px', display: 'block' }}>Color</label>
              <div className="color-options">
                {product.colors.map(color => (
                  <div
                    key={color}
                    className={`color-option ${selectedColor === color ? 'active' : ''}`}
                    onClick={() => setSelectedColor(color)}
                  >
                    {color}
                  </div>
                ))}
              </div>
            </div>
          )}
          <div style={{ marginBottom: '20px' }}>
            <label style={{ fontWeight: 600, marginBottom: '8px', display: 'block' }}>Quantity</label>
            <div className="quantity-control">
              <button onClick={() => setQuantity(Math.max(1, quantity - 1))}>−</button>
              <span>{quantity}</span>
              <button onClick={() => setQuantity(Math.min(product.stock_quantity, quantity + 1))}>+</button>
            </div>
          </div>
          <button
            className="btn btn-primary"
            onClick={handleAddToCart}
            disabled={adding || product.stock_quantity === 0}
            style={{ width: '100%', padding: '14px' }}
          >
            {adding ? 'Adding...' : 'Add to Cart'}
          </button>
        </div>
      </div>
      {toast && <div className={`toast ${toast.includes('Added') ? 'success' : 'error'}`}>{toast}</div>}
    </div>
  );
}

function getCategoryColor(category: string): string {
  const colors: Record<string, string> = {
    electronics: 'blue',
    clothing: 'pink',
    home: 'orange',
    sports: 'green',
    beauty: 'purple'
  };
  return colors[category] || 'gray';
}
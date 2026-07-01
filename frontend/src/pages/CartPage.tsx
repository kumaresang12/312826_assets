import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_cart, update_cart_item, remove_cart_item, clear_cart } from '../api-client';
import type { CartResponse } from '../types';
import { SESSION_ID } from '../components/Layout';
import { BASE } from '../api-client';

export default function CartPage() {
  const navigate = useNavigate();
  const [cart, setCart] = useState<CartResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadCart();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadCart = async () => {
    try {
      const res = await get_cart(SESSION_ID);
      setCart(res);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleQuantityChange = async (itemId: string, newQuantity: number) => {
    if (newQuantity < 1) return;
    setUpdating(itemId);
    try {
      const res = await update_cart_item(itemId, { quantity: newQuantity });
      setCart(res);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdating(null);
    }
  };

  const handleRemove = async (itemId: string) => {
    if (!window.confirm('Remove this item from cart?')) return;
    setUpdating(itemId);
    try {
      const res = await remove_cart_item(itemId);
      setCart(res);
      setToast('Item removed');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdating(null);
    }
  };

  const handleClearCart = async () => {
    if (!window.confirm('Clear entire cart?')) return;
    try {
      await clear_cart(SESSION_ID);
      setCart({ ...cart!, items: [], item_count: 0, subtotal: 0, tax: 0, shipping: 0, total: 0 });
      setToast('Cart cleared');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  if (loading) {
    return <div className="loading"><div className="spinner"></div></div>;
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="empty-state">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/>
          <path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6"/>
        </svg>
        <h3>Your cart is empty</h3>
        <p>Start shopping to add items</p>
        <button className="btn btn-primary" onClick={() => navigate('/products')}>
          Continue Shopping
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header flex flex-between flex-center">
        <div>
          <h1>Shopping Cart</h1>
          <p>{cart.item_count} item{cart.item_count !== 1 ? 's' : ''}</p>
        </div>
        <button className="btn btn-danger btn-sm" onClick={handleClearCart}>
          Clear Cart
        </button>
      </div>
      <div className="grid grid-2" style={{ gap: '40px' }}>
        <div className="card">
          {cart.items.map(item => (
            <div key={item.id} className="cart-item">
              <img
                className="cart-item-image"
                src={item.product_image || `${BASE}/placeholder-product.jpg`}
                alt={item.product_name}
              />
              <div className="cart-item-details">
                <div className="cart-item-title">{item.product_name}</div>
                <div className="cart-item-meta">
                  {item.selected_size && <span>Size: {item.selected_size}</span>}
                  {item.selected_size && item.selected_color && <span> • </span>}
                  {item.selected_color && <span>Color: {item.selected_color}</span>}
                </div>
                <div className="cart-item-price">${item.unit_price.toFixed(2)} each</div>
              </div>
              <div className="cart-item-actions">
                <div className="quantity-control">
                  <button
                    onClick={() => handleQuantityChange(item.id, item.quantity - 1)}
                    disabled={updating === item.id || item.quantity <= 1}
                  >
                    −
                  </button>
                  <span>{item.quantity}</span>
                  <button
                    onClick={() => handleQuantityChange(item.id, item.quantity + 1)}
                    disabled={updating === item.id}
                  >
                    +
                  </button>
                </div>
                <div style={{ fontWeight: 600, minWidth: '80px', textAlign: 'right' }}>
                  ${item.subtotal.toFixed(2)}
                </div>
                <button
                  className="btn btn-danger btn-sm"
                  onClick={() => handleRemove(item.id)}
                  disabled={updating === item.id}
                >
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
        <div>
          <div className="cart-summary">
            <h3 style={{ marginBottom: '16px' }}>Order Summary</h3>
            <div className="cart-summary-row">
              <span>Subtotal</span>
              <span>${cart.subtotal.toFixed(2)}</span>
            </div>
            <div className="cart-summary-row">
              <span>Tax</span>
              <span>${cart.tax.toFixed(2)}</span>
            </div>
            <div className="cart-summary-row">
              <span>Shipping</span>
              <span>{cart.shipping === 0 ? 'Free' : `$${cart.shipping.toFixed(2)}`}</span>
            </div>
            <div className="cart-summary-row total">
              <span>Total</span>
              <span>${cart.total.toFixed(2)}</span>
            </div>
          </div>
          <button
            className="btn btn-primary"
            style={{ width: '100%', marginTop: '16px', padding: '14px' }}
            onClick={() => navigate('/checkout')}
          >
            Proceed to Checkout
          </button>
          <button
            className="btn btn-secondary"
            style={{ width: '100%', marginTop: '8px' }}
            onClick={() => navigate('/products')}
          >
            Continue Shopping
          </button>
        </div>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
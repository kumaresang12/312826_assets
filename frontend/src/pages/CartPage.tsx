import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_cart, update_cart_item, remove_cart_item, clear_cart, list_user_addresses, create_checkout_session } from '../api-client';
import type { CartResponse, AddressResponse } from '../types';
import { BASE } from '../api-client';

export default function CartPage() {
  const navigate = useNavigate();
  const [cart, setCart] = useState<CartResponse | null>(null);
  const [addresses, setAddresses] = useState<AddressResponse[]>([]);
  const [selectedAddress, setSelectedAddress] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);
  const [checkingOut, setCheckingOut] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadCart = async () => {
    setLoading(true);
    try {
      const data = await get_cart();
      setCart(data);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadAddresses = async () => {
    try {
      const addrs = await list_user_addresses();
      setAddresses(addrs);
      const def = addrs.find(a => a.is_default);
      if (def) setSelectedAddress(def.id);
      else if (addrs.length > 0) setSelectedAddress(addrs[0].id);
    } catch { /* ignore */ }
  };

  useEffect(() => { loadCart(); loadAddresses(); }, []);

  const handleQuantityChange = async (itemId: string, qty: number) => {
    if (qty < 1 || qty > 99) return;
    setUpdating(itemId);
    try {
      const updated = await update_cart_item(itemId, { quantity: qty });
      setCart(updated);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setUpdating(null);
    }
  };

  const handleRemove = async (itemId: string) => {
    if (!window.confirm('Remove this item?')) return;
    setUpdating(itemId);
    try {
      await remove_cart_item(itemId);
      loadCart();
      setToast('Item removed');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setUpdating(null);
    }
  };

  const handleClearCart = async () => {
    if (!window.confirm('Clear all items from cart?')) return;
    try {
      await clear_cart();
      loadCart();
      setToast('Cart cleared');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleCheckout = async () => {
    if (!selectedAddress) {
      setToast('Please select a shipping address');
      return;
    }
    setCheckingOut(true);
    try {
      const res = await create_checkout_session({ shipping_address_id: selectedAddress });
      window.location.href = res.checkout_url;
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setCheckingOut(false);
    }
  };

  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  if (loading) return <div className="loading"><div className="spinner" /></div>;

  if (!cart || cart.items.length === 0) {
    return (
      <div className="card empty-state">
        <div className="empty-state-icon">🛒</div>
        <div className="empty-state-title">Your cart is empty</div>
        <p style={{ marginBottom: '1.5rem' }}>Start shopping to add items to your cart</p>
        <button className="btn btn-primary" onClick={() => navigate('/products')}>Browse Products</button>
      </div>
    );
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 350px', gap: '1.5rem' }}>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Shopping Cart ({cart.item_count} items)</h2>
          <button className="btn btn-secondary btn-sm" onClick={handleClearCart}>Clear Cart</button>
        </div>
        {cart.items.map(item => (
          <div key={item.id} className="cart-item">
            <img src={item.product_image || `${BASE}/placeholder.jpg`} alt={item.product_name} className="cart-item-image" />
            <div className="cart-item-details">
              <div className="cart-item-name" onClick={() => navigate(`/products/${item.product_id}`)} style={{ cursor: 'pointer' }}>
                {item.product_name}
              </div>
              <div className="cart-item-price">${item.unit_price.toFixed(2)} each</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>Stock: {item.stock_available}</div>
            </div>
            <div className="cart-item-actions">
              <div className="quantity-control">
                <button className="quantity-btn" disabled={updating === item.id || item.quantity <= 1}
                  onClick={() => handleQuantityChange(item.id, item.quantity - 1)}>-</button>
                <span className="quantity-value">{item.quantity}</span>
                <button className="quantity-btn" disabled={updating === item.id || item.quantity >= item.stock_available}
                  onClick={() => handleQuantityChange(item.id, item.quantity + 1)}>+</button>
              </div>
              <div style={{ fontWeight: 600, minWidth: '80px', textAlign: 'right' }}>${item.subtotal.toFixed(2)}</div>
              <button className="btn btn-icon btn-secondary" onClick={() => handleRemove(item.id)} disabled={updating === item.id}>
                🗑️
              </button>
            </div>
          </div>
        ))}
      </div>
      <div>
        <div className="card cart-summary">
          <h3 style={{ marginBottom: '1rem' }}>Order Summary</h3>
          <div className="cart-summary-row">
            <span>Subtotal</span>
            <span>${cart.subtotal.toFixed(2)}</span>
          </div>
          <div className="cart-summary-row">
            <span>Tax (estimate)</span>
            <span>${cart.tax_estimate.toFixed(2)}</span>
          </div>
          <div className="cart-summary-row">
            <span>Shipping (estimate)</span>
            <span>${cart.shipping_estimate.toFixed(2)}</span>
          </div>
          <div className="cart-summary-row cart-summary-total">
            <span>Total</span>
            <span>${cart.total.toFixed(2)}</span>
          </div>
          <div className="form-group" style={{ marginTop: '1rem' }}>
            <label className="form-label">Shipping Address</label>
            {addresses.length === 0 ? (
              <div style={{ fontSize: '0.875rem', color: 'var(--gray-500)' }}>
                <button className="btn btn-secondary btn-sm" onClick={() => navigate('/addresses')}>Add Address</button>
              </div>
            ) : (
              <select className="form-select" value={selectedAddress} onChange={(e) => setSelectedAddress(e.target.value)}>
                {addresses.map(a => (
                  <option key={a.id} value={a.id}>{a.label || `${a.address_line1}, ${a.city}`}</option>
                ))}
              </select>
            )}
          </div>
          <button className="btn btn-primary" style={{ width: '100%', marginTop: '1rem' }}
            onClick={handleCheckout} disabled={checkingOut || addresses.length === 0}>
            {checkingOut ? 'Processing...' : 'Proceed to Checkout'}
          </button>
          <button className="btn btn-secondary" style={{ width: '100%', marginTop: '0.5rem' }}
            onClick={() => navigate('/products')}>
            Continue Shopping
          </button>
        </div>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
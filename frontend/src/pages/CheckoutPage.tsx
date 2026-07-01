import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_cart, create_order } from '../api-client';
import type { CartResponse, AddressInput, PaymentMethod, OrderCreateRequest } from '../types';
import { PAYMENT_METHOD_OPTIONS } from '../types';
import { SESSION_ID } from '../components/Layout';

const DEMO_USER_ID = 'demo-user-' + Math.random().toString(36).substring(7);

const emptyAddress: AddressInput = {
  full_name: '',
  street: '',
  city: '',
  state: '',
  postal_code: '',
  country: '',
  phone: null
};

export default function CheckoutPage() {
  const navigate = useNavigate();
  const [cart, setCart] = useState<CartResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState(1);
  const [shipping, setShipping] = useState<AddressInput>({ ...emptyAddress });
  const [billing, setBilling] = useState<AddressInput>({ ...emptyAddress });
  const [sameAsShipping, setSameAsShipping] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('credit_card');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const load = async () => {
      try {
        const res = await get_cart(SESSION_ID);
        if (res.items.length === 0) {
          navigate('/cart');
          return;
        }
        setCart(res);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [navigate]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const validateAddress = (addr: AddressInput, prefix: string): Record<string, string> => {
    const errs: Record<string, string> = {};
    if (!addr.full_name.trim()) errs[`${prefix}_full_name`] = 'Required';
    if (!addr.street.trim()) errs[`${prefix}_street`] = 'Required';
    if (!addr.city.trim()) errs[`${prefix}_city`] = 'Required';
    if (!addr.state.trim()) errs[`${prefix}_state`] = 'Required';
    if (!addr.postal_code.trim()) errs[`${prefix}_postal_code`] = 'Required';
    if (!addr.country.trim()) errs[`${prefix}_country`] = 'Required';
    return errs;
  };

  const handleNextStep = () => {
    if (step === 1) {
      const errs = validateAddress(shipping, 'shipping');
      if (Object.keys(errs).length > 0) {
        setErrors(errs);
        return;
      }
      if (sameAsShipping) {
        setBilling({ ...shipping });
      }
    } else if (step === 2) {
      if (!sameAsShipping) {
        const errs = validateAddress(billing, 'billing');
        if (Object.keys(errs).length > 0) {
          setErrors(errs);
          return;
        }
      }
    }
    setErrors({});
    setStep(step + 1);
  };

  const handlePlaceOrder = async () => {
    setSubmitting(true);
    try {
      const orderData: OrderCreateRequest = {
        user_id: DEMO_USER_ID,
        session_id: SESSION_ID,
        shipping_address: shipping,
        billing_address: sameAsShipping ? shipping : billing,
        payment_method: paymentMethod,
        notes: notes.trim() || null
      };
      const order = await create_order(orderData);
      navigate(`/orders/${order.id}`);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const renderAddressForm = (
    addr: AddressInput,
    setAddr: React.Dispatch<React.SetStateAction<AddressInput>>,
    prefix: string
  ) => (
    <div className="grid grid-2">
      <div className="form-group">
        <label>Full Name *</label>
        <input
          className={`input ${errors[`${prefix}_full_name`] ? 'error' : ''}`}
          value={addr.full_name}
          onChange={e => setAddr({ ...addr, full_name: e.target.value })}
        />
        {errors[`${prefix}_full_name`] && <small style={{ color: '#ef4444' }}>{errors[`${prefix}_full_name`]}</small>}
      </div>
      <div className="form-group">
        <label>Phone</label>
        <input
          className="input"
          value={addr.phone || ''}
          onChange={e => setAddr({ ...addr, phone: e.target.value || null })}
        />
      </div>
      <div className="form-group" style={{ gridColumn: 'span 2' }}>
        <label>Street Address *</label>
        <input
          className={`input ${errors[`${prefix}_street`] ? 'error' : ''}`}
          value={addr.street}
          onChange={e => setAddr({ ...addr, street: e.target.value })}
        />
        {errors[`${prefix}_street`] && <small style={{ color: '#ef4444' }}>{errors[`${prefix}_street`]}</small>}
      </div>
      <div className="form-group">
        <label>City *</label>
        <input
          className={`input ${errors[`${prefix}_city`] ? 'error' : ''}`}
          value={addr.city}
          onChange={e => setAddr({ ...addr, city: e.target.value })}
        />
        {errors[`${prefix}_city`] && <small style={{ color: '#ef4444' }}>{errors[`${prefix}_city`]}</small>}
      </div>
      <div className="form-group">
        <label>State *</label>
        <input
          className={`input ${errors[`${prefix}_state`] ? 'error' : ''}`}
          value={addr.state}
          onChange={e => setAddr({ ...addr, state: e.target.value })}
        />
        {errors[`${prefix}_state`] && <small style={{ color: '#ef4444' }}>{errors[`${prefix}_state`]}</small>}
      </div>
      <div className="form-group">
        <label>Postal Code *</label>
        <input
          className={`input ${errors[`${prefix}_postal_code`] ? 'error' : ''}`}
          value={addr.postal_code}
          onChange={e => setAddr({ ...addr, postal_code: e.target.value })}
        />
        {errors[`${prefix}_postal_code`] && <small style={{ color: '#ef4444' }}>{errors[`${prefix}_postal_code`]}</small>}
      </div>
      <div className="form-group">
        <label>Country *</label>
        <input
          className={`input ${errors[`${prefix}_country`] ? 'error' : ''}`}
          value={addr.country}
          onChange={e => setAddr({ ...addr, country: e.target.value })}
        />
        {errors[`${prefix}_country`] && <small style={{ color: '#ef4444' }}>{errors[`${prefix}_country`]}</small>}
      </div>
    </div>
  );

  if (loading) {
    return <div className="loading"><div className="spinner"></div></div>;
  }

  if (!cart) {
    return null;
  }

  return (
    <div>
      <div className="page-header">
        <h1>Checkout</h1>
      </div>
      <div className="checkout-steps">
        <div className={`checkout-step ${step >= 1 ? 'active' : ''} ${step > 1 ? 'completed' : ''}`}>
          <span className="step-number">1</span>
          <span>Shipping</span>
        </div>
        <div className={`checkout-step ${step >= 2 ? 'active' : ''} ${step > 2 ? 'completed' : ''}`}>
          <span className="step-number">2</span>
          <span>Billing</span>
        </div>
        <div className={`checkout-step ${step >= 3 ? 'active' : ''}`}>
          <span className="step-number">3</span>
          <span>Payment</span>
        </div>
      </div>
      <div className="grid grid-2" style={{ gap: '40px' }}>
        <div className="card">
          {step === 1 && (
            <>
              <h2 style={{ marginBottom: '20px' }}>Shipping Address</h2>
              {renderAddressForm(shipping, setShipping, 'shipping')}
            </>
          )}
          {step === 2 && (
            <>
              <h2 style={{ marginBottom: '20px' }}>Billing Address</h2>
              <div className="form-group" style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
                <input
                  type="checkbox"
                  id="same-as-shipping"
                  checked={sameAsShipping}
                  onChange={e => {
                    setSameAsShipping(e.target.checked);
                    if (e.target.checked) setBilling({ ...shipping });
                  }}
                />
                <label htmlFor="same-as-shipping" style={{ marginBottom: 0 }}>Same as shipping address</label>
              </div>
              {!sameAsShipping && renderAddressForm(billing, setBilling, 'billing')}
            </>
          )}
          {step === 3 && (
            <>
              <h2 style={{ marginBottom: '20px' }}>Payment Method</h2>
              <div className="form-group">
                {PAYMENT_METHOD_OPTIONS.map(method => (
                  <div key={method} style={{ marginBottom: '12px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                      <input
                        type="radio"
                        name="payment"
                        value={method}
                        checked={paymentMethod === method}
                        onChange={() => setPaymentMethod(method)}
                      />
                      {method.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </label>
                  </div>
                ))}
              </div>
              <div className="form-group">
                <label>Order Notes (optional)</label>
                <textarea
                  className="input"
                  rows={3}
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="Special instructions..."
                />
              </div>
            </>
          )}
          <div className="flex gap-8" style={{ marginTop: '24px' }}>
            {step > 1 && (
              <button className="btn btn-secondary" onClick={() => setStep(step - 1)}>
                Back
              </button>
            )}
            {step === 1 && (
              <button className="btn btn-secondary" onClick={() => navigate('/cart')}>
                Back to Cart
              </button>
            )}
            {step < 3 && (
              <button className="btn btn-primary" onClick={handleNextStep}>
                Continue
              </button>
            )}
            {step === 3 && (
              <button
                className="btn btn-primary"
                onClick={handlePlaceOrder}
                disabled={submitting}
              >
                {submitting ? 'Processing...' : 'Place Order'}
              </button>
            )}
          </div>
        </div>
        <div>
          <div className="cart-summary">
            <h3 style={{ marginBottom: '16px' }}>Order Summary</h3>
            {cart.items.map(item => (
              <div key={item.id} className="cart-summary-row" style={{ fontSize: '14px' }}>
                <span>{item.product_name} × {item.quantity}</span>
                <span>${item.subtotal.toFixed(2)}</span>
              </div>
            ))}
            <div className="cart-summary-row" style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid var(--border)' }}>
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
        </div>
      </div>
      {toast && <div className="toast error">{toast}</div>}
    </div>
  );
}
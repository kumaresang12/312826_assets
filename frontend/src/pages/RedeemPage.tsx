import { useState } from 'react';
import { redeem_loyalty_points } from '../api-client';
import type { RedeemRequest } from '../types';

export default function RedeemPage() {
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [formData, setFormData] = useState<RedeemRequest>({
    customer_email: '',
    points_to_redeem: 0,
    order_id: ''
  });

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.customer_email || !formData.points_to_redeem || !formData.order_id) {
      setToast('All fields are required');
      return;
    }

    try {
      setLoading(true);
      await redeem_loyalty_points(formData);
      setToast('Points redeemed successfully!');
      setFormData({
        customer_email: '',
        points_to_redeem: 0,
        order_id: ''
      });
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Redeem Loyalty Points</h1>
        <p className="page-subtitle">Process customer loyalty point redemptions</p>
      </div>

      <div className="card" style={{ maxWidth: '600px', margin: '0 auto' }}>
        <div className="card-header">
          <h2 className="card-title">Redeem Points</h2>
        </div>
        <div className="card-body">
          <form onSubmit={handleRedeem}>
            <div className="form-group">
              <label className="form-label">Customer Email *</label>
              <input
                type="email"
                className="form-input"
                value={formData.customer_email}
                onChange={(e) => setFormData(prev => ({ ...prev, customer_email: e.target.value }))}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Points to Redeem *</label>
              <input
                type="number"
                min="1"
                className="form-input"
                value={formData.points_to_redeem}
                onChange={(e) => setFormData(prev => ({ ...prev, points_to_redeem: Number(e.target.value) }))}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Order ID *</label>
              <input
                type="text"
                className="form-input"
                value={formData.order_id}
                onChange={(e) => setFormData(prev => ({ ...prev, order_id: e.target.value }))}
                placeholder="UUID of the order to apply redemption"
                required
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Processing...' : 'Redeem Points'}
            </button>
          </form>
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
          <button 
            onClick={() => setToast(null)}
            style={{ 
              background: 'none', 
              border: 'none', 
              float: 'right', 
              cursor: 'pointer',
              marginLeft: '1rem'
            }}
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
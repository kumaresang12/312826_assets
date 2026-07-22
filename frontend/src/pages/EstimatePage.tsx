import { useState } from 'react';
import type { PricingEstimateRequest, PricingEstimateResponse } from '../types';
import { SHIPMENT_TYPE_OPTIONS, SPECIAL_HANDLING_OPTIONS } from '../types';
import { calculate_pricing_estimate } from '../api-client';

export default function EstimatePage() {
  const [loading, setLoading] = useState(false);
  const [estimate, setEstimate] = useState<PricingEstimateResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const [form, setForm] = useState<PricingEstimateRequest>({
    pickup_address: '',
    delivery_address: '',
    shipment_type: 'PARCEL',
    weight_kg: 1,
    special_handling: []
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError(null);
      const result = await calculate_pricing_estimate(form);
      setEstimate(result);
    } catch (err) {
      setError((err as Error).message);
      setEstimate(null);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return `$${amount.toFixed(2)}`;
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Get Pricing Estimate</h1>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Shipment Details</h2>
          </div>
          <div className="card-body">
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label required">Pickup Address</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.pickup_address}
                  onChange={(e) => setForm(prev => ({ ...prev, pickup_address: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Delivery Address</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.delivery_address}
                  onChange={(e) => setForm(prev => ({ ...prev, delivery_address: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Shipment Type</label>
                <select
                  className="form-input"
                  value={form.shipment_type}
                  onChange={(e) => setForm(prev => ({ ...prev, shipment_type: e.target.value as any }))}
                  required
                >
                  {SHIPMENT_TYPE_OPTIONS.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Weight (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  min="0.5"
                  className="form-input"
                  value={form.weight_kg}
                  onChange={(e) => setForm(prev => ({ ...prev, weight_kg: Number(e.target.value) }))}
                  required
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Length (cm)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="1"
                    className="form-input"
                    value={form.length_cm || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, length_cm: e.target.value ? Number(e.target.value) : undefined }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Width (cm)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="1"
                    className="form-input"
                    value={form.width_cm || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, width_cm: e.target.value ? Number(e.target.value) : undefined }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Height (cm)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="1"
                    className="form-input"
                    value={form.height_cm || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, height_cm: e.target.value ? Number(e.target.value) : undefined }))}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Special Handling</label>
                <div className="checkbox-group">
                  {SPECIAL_HANDLING_OPTIONS.map(option => (
                    <div key={option} className="checkbox-item">
                      <input
                        type="checkbox"
                        checked={form.special_handling?.includes(option) || false}
                        onChange={(e) => {
                          const current = form.special_handling || [];
                          if (e.target.checked) {
                            setForm(prev => ({ ...prev, special_handling: [...current, option] }));
                          } else {
                            setForm(prev => ({ ...prev, special_handling: current.filter(h => h !== option) }));
                          }
                        }}
                      />
                      <span>{option}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Declared Value</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="form-input"
                  value={form.declared_value || ''}
                  onChange={(e) => setForm(prev => ({ ...prev, declared_value: e.target.value ? Number(e.target.value) : undefined }))}
                />
              </div>
              <button type="submit" className="btn" disabled={loading}>
                {loading ? 'Calculating...' : 'Get Estimate'}
              </button>
            </form>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Pricing Estimate</h2>
          </div>
          <div className="card-body">
            {error && (
              <div className="error">{error}</div>
            )}
            
            {estimate ? (
              <div>
                <div className="detail-grid">
                  <div className="detail-item">
                    <div className="detail-label">Base Rate</div>
                    <div className="detail-value">{formatCurrency(estimate.base_rate)}</div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-label">Distance Charge</div>
                    <div className="detail-value">{formatCurrency(estimate.distance_charge)}</div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-label">Weight Charge</div>
                    <div className="detail-value">{formatCurrency(estimate.weight_charge)}</div>
                  </div>
                  {estimate.special_handling_charges && (
                    <div className="detail-item">
                      <div className="detail-label">Special Handling</div>
                      <div className="detail-value">{formatCurrency(estimate.special_handling_charges)}</div>
                    </div>
                  )}
                  {estimate.location_surcharge && (
                    <div className="detail-item">
                      <div className="detail-label">Location Surcharge</div>
                      <div className="detail-value">{formatCurrency(estimate.location_surcharge)}</div>
                    </div>
                  )}
                  {estimate.fuel_surcharge && (
                    <div className="detail-item">
                      <div className="detail-label">Fuel Surcharge</div>
                      <div className="detail-value">{formatCurrency(estimate.fuel_surcharge)}</div>
                    </div>
                  )}
                  {estimate.tax_amount && (
                    <div className="detail-item">
                      <div className="detail-label">Tax</div>
                      <div className="detail-value">{formatCurrency(estimate.tax_amount)}</div>
                    </div>
                  )}
                  <div className="detail-item">
                    <div className="detail-label">Estimated Distance</div>
                    <div className="detail-value">{estimate.estimated_distance_km} km</div>
                  </div>
                  {estimate.estimated_transit_days && (
                    <div className="detail-item">
                      <div className="detail-label">Transit Days</div>
                      <div className="detail-value">{estimate.estimated_transit_days} days</div>
                    </div>
                  )}
                </div>

                <div style={{ marginTop: '2rem', padding: '1rem', background: 'var(--gray-50)', borderRadius: '0.5rem', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.875rem', color: 'var(--gray-600)', marginBottom: '0.5rem' }}>
                    Total Estimated Cost
                  </div>
                  <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--primary)' }}>
                    {formatCurrency(estimate.total_amount)}
                  </div>
                </div>

                {estimate.breakdown && estimate.breakdown.length > 0 && (
                  <div style={{ marginTop: '2rem' }}>
                    <h3 style={{ fontSize: '1.125rem', fontWeight: '600', marginBottom: '1rem' }}>
                      Cost Breakdown
                    </h3>
                    {estimate.breakdown.map((item, index) => (
                      <div key={index} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--gray-200)' }}>
                        <span>{item.description}</span>
                        <span>{item.amount ? formatCurrency(item.amount) : 'N/A'}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="empty-state">
                Fill in the shipment details and click "Get Estimate" to see pricing information.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
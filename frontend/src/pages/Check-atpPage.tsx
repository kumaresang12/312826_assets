import { useState } from 'react';
import { check_atp } from '../api-client';
import type { AtpItem, AtpCheckResponse } from '../types';
export default function CheckAtpPage() {
  const [items, setItems] = useState<AtpItem[]>([{ sku: '', quantity: 1 }]);
  const [result, setResult] = useState<AtpCheckResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const addItem = () => setItems((prev) => [...prev, { sku: '', quantity: 1 }]);
  const removeItem = (idx: number) => setItems((prev) => prev.filter((_, i) => i !== idx));
  const updateItem = (idx: number, field: keyof AtpItem, value: string | number) => {
    setItems((prev) => prev.map((item, i) => i === idx ? { ...item, [field]: value } : item));
  };
  const handleCheck = async () => {
    const validItems = items.filter((i) => i.sku.trim() && i.quantity > 0);
    if (validItems.length === 0) {
      setToast('Add at least one item with SKU and quantity');
      return;
    }
    setLoading(true);
    try {
      const data = await check_atp({ items: validItems });
      setResult(data);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Check ATP (Available-to-Promise)</h1>
      </div>
      <div className="card">
        <h3 style={{ marginBottom: '1rem', fontSize: '1rem', fontWeight: 600 }}>Items to Check</h3>
        {items.map((item, idx) => (
          <div key={idx} style={{ display: 'flex', gap: '0.75rem', marginBottom: '0.75rem', alignItems: 'flex-end' }}>
            <div className="form-group" style={{ flex: 2, marginBottom: 0 }}>
              <label className="form-label">SKU</label>
              <input className="form-input" value={item.sku} onChange={(e) => updateItem(idx, 'sku', e.target.value)} placeholder="Enter SKU..." />
            </div>
            <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
              <label className="form-label">Quantity</label>
              <input className="form-input" type="number" min="1" value={item.quantity} onChange={(e) => updateItem(idx, 'quantity', Number(e.target.value))} />
            </div>
            <button className="btn btn-secondary btn-sm" onClick={() => removeItem(idx)} disabled={items.length === 1}>✕</button>
          </div>
        ))}
        <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
          <button className="btn btn-secondary" onClick={addItem}>+ Add Item</button>
          <button className="btn btn-primary" onClick={handleCheck} disabled={loading}>{loading ? 'Checking...' : 'Check Availability'}</button>
        </div>
      </div>
      {result && (
        <div className="card" style={{ marginTop: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Results</h3>
            <span className={`status-pill ${result.available ? 'status-green' : 'status-red'}`}>
              {result.available ? '✓ All Available' : '✗ Not All Available'}
            </span>
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th>SKU</th>
                <th>Requested</th>
                <th>Available</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {result.items.map((item, idx) => (
                <tr key={idx}>
                  <td>{item.sku}</td>
                  <td>{item.requested_quantity}</td>
                  <td>{item.available_quantity}</td>
                  <td>
                    {item.is_available ? (
                      <span style={{ color: 'var(--success)' }}>✓ Available</span>
                    ) : (
                      <span style={{ color: 'var(--danger)' }}>✗ Insufficient</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}
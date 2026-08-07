import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_cost_center, update_cost_center } from '../api-client';
import type { CostCenterResponse, CostCenterUpdate } from '../types';
const formatCurrency = (val: number) => `$${val.toFixed(2)}`;
export default function CostCenterDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<CostCenterResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<CostCenterUpdate>({});
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try { const res = await get_cost_center(id); setItem(res); }
      catch (e) { showToast((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const openEdit = () => {
    if (!item) return;
    setEditForm({
      name: item.name, description: item.description || undefined,
      budget_amount: item.budget_amount, budget_owner: item.budget_owner, is_active: item.is_active
    });
    setShowEditModal(true);
  };
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      const updated = await update_cost_center(id, editForm);
      setItem(updated);
      setShowEditModal(false);
      showToast('Cost center updated');
    } catch (e) { showToast((e as Error).message); }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!item) return <div className="empty-state"><p>Cost center not found</p><button className="btn btn-primary" onClick={() => navigate('/cost-centers')}>Back to List</button></div>;
  const utilizationPct = item.budget_amount > 0 ? (item.spent_amount / item.budget_amount * 100).toFixed(1) : '0';
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div className="detail-title">
          <button className="btn btn-secondary" onClick={() => navigate('/cost-centers')}>← Back</button>
          <h1>{item.code}</h1>
          <span className={`pill ${item.is_active ? 'pill-green' : 'pill-gray'}`}>{item.is_active ? 'Active' : 'Inactive'}</span>
        </div>
        <div className="detail-actions"><button className="btn btn-secondary" onClick={openEdit}>Edit</button></div>
      </div>
      <div className="card">
        <h2 style={{ marginBottom: '1rem' }}>{item.name}</h2>
        {item.description && <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>{item.description}</p>}
        <div className="detail-grid">
          <div className="detail-field"><label>Budget Amount</label><p className="currency">{formatCurrency(item.budget_amount)}</p></div>
          <div className="detail-field"><label>Spent Amount</label><p className="currency">{formatCurrency(item.spent_amount)}</p></div>
          <div className="detail-field"><label>Available</label><p className="currency">{formatCurrency(item.available_amount)}</p></div>
          <div className="detail-field"><label>Utilization</label><p>{utilizationPct}%</p></div>
          <div className="detail-field"><label>Budget Owner</label><p>{item.budget_owner}</p></div>
          <div className="detail-field"><label>Created</label><p>{new Date(item.created_at).toLocaleDateString()}</p></div>
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Cost Center</h2><button className="modal-close" onClick={() => setShowEditModal(false)}>×</button></div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value || undefined }))} /></div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group"><label className="form-label">Budget Amount</label><input className="form-input" type="number" step="0.01" min={0} value={editForm.budget_amount || 0} onChange={e => setEditForm(f => ({ ...f, budget_amount: Number(e.target.value) }))} /></div>
                  <div className="form-group"><label className="form-label">Budget Owner</label><input className="form-input" value={editForm.budget_owner || ''} onChange={e => setEditForm(f => ({ ...f, budget_owner: e.target.value }))} /></div>
                </div>
                <div className="form-group">
                  <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <input type="checkbox" checked={editForm.is_active ?? true} onChange={e => setEditForm(f => ({ ...f, is_active: e.target.checked }))} />
                    Active
                  </label>
                </div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button type="submit" className="btn btn-primary">Update</button></div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
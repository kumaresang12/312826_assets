import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_vendor, update_vendor } from '../api-client';
import type { VendorResponse, VendorUpdate } from '../types';
import { VENDOR_STATUS_OPTIONS, COMPLIANCE_TIER_OPTIONS } from '../types';
const statusColor: Record<string, string> = { ACTIVE: 'pill-green', INACTIVE: 'pill-gray', PENDING_REVIEW: 'pill-yellow', SUSPENDED: 'pill-red' };
const tierColor: Record<string, string> = { TIER_1: 'pill-purple', TIER_2: 'pill-blue', STANDARD: 'pill-gray' };
export default function VendorDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<VendorResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<VendorUpdate>({});
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try { const res = await get_vendor(id); setItem(res); }
      catch (e) { showToast((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const openEdit = () => {
    if (!item) return;
    setEditForm({
      name: item.name, legal_name: item.legal_name, tax_id: item.tax_id || undefined,
      contact_email: item.contact_email, contact_phone: item.contact_phone, address: item.address,
      status: item.status, compliance_tier: item.compliance_tier, payment_terms: item.payment_terms,
      notes: item.notes || undefined
    });
    setShowEditModal(true);
  };
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      const updated = await update_vendor(id, editForm);
      setItem(updated);
      setShowEditModal(false);
      showToast('Vendor updated');
    } catch (e) { showToast((e as Error).message); }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!item) return <div className="empty-state"><p>Vendor not found</p><button className="btn btn-primary" onClick={() => navigate('/vendors')}>Back to List</button></div>;
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div className="detail-title">
          <button className="btn btn-secondary" onClick={() => navigate('/vendors')}>← Back</button>
          <h1>{item.name}</h1>
          <span className={`pill ${statusColor[item.status]}`}>{item.status}</span>
        </div>
        <div className="detail-actions"><button className="btn btn-secondary" onClick={openEdit}>Edit</button></div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-field"><label>Vendor Code</label><p>{item.vendor_code}</p></div>
          <div className="detail-field"><label>Legal Name</label><p>{item.legal_name}</p></div>
          <div className="detail-field"><label>Tax ID</label><p>{item.tax_id || '-'}</p></div>
          <div className="detail-field"><label>Compliance Tier</label><p><span className={`pill ${tierColor[item.compliance_tier]}`}>{item.compliance_tier}</span></p></div>
          <div className="detail-field"><label>Email</label><p>{item.contact_email}</p></div>
          <div className="detail-field"><label>Phone</label><p>{item.contact_phone}</p></div>
          <div className="detail-field"><label>Payment Terms</label><p>{item.payment_terms}</p></div>
          <div className="detail-field"><label>Created</label><p>{new Date(item.created_at).toLocaleDateString()}</p></div>
        </div>
        <div className="detail-field" style={{ marginTop: '1rem' }}><label>Address</label><p>{item.address}</p></div>
        {item.notes && <div className="detail-field" style={{ marginTop: '1rem' }}><label>Notes</label><p>{item.notes}</p></div>}
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Vendor</h2><button className="modal-close" onClick={() => setShowEditModal(false)}>×</button></div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Legal Name</label><input className="form-input" value={editForm.legal_name || ''} onChange={e => setEditForm(f => ({ ...f, legal_name: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Tax ID</label><input className="form-input" value={editForm.tax_id || ''} onChange={e => setEditForm(f => ({ ...f, tax_id: e.target.value || undefined }))} /></div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group"><label className="form-label">Email</label><input className="form-input" type="email" value={editForm.contact_email || ''} onChange={e => setEditForm(f => ({ ...f, contact_email: e.target.value }))} /></div>
                  <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={editForm.contact_phone || ''} onChange={e => setEditForm(f => ({ ...f, contact_phone: e.target.value }))} /></div>
                </div>
                <div className="form-group"><label className="form-label">Address</label><textarea className="form-textarea" value={editForm.address || ''} onChange={e => setEditForm(f => ({ ...f, address: e.target.value }))} /></div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                  <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as typeof f.status }))}>{VENDOR_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
                  <div className="form-group"><label className="form-label">Compliance Tier</label><select className="form-select" value={editForm.compliance_tier || ''} onChange={e => setEditForm(f => ({ ...f, compliance_tier: e.target.value as typeof f.compliance_tier }))}>{COMPLIANCE_TIER_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
                  <div className="form-group"><label className="form-label">Payment Terms</label><input className="form-input" value={editForm.payment_terms || ''} onChange={e => setEditForm(f => ({ ...f, payment_terms: e.target.value }))} /></div>
                </div>
                <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm(f => ({ ...f, notes: e.target.value || undefined }))} /></div>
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
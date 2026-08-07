import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_supplier, update_supplier, verify_supplier_bank } from '../api-client';
import type { SupplierResponse, SupplierUpdateRequest } from '../types';
export default function SupplierDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [supplier, setSupplier] = useState<SupplierResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [form, setForm] = useState<SupplierUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    if (id) loadSupplier();
  }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const loadSupplier = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_supplier(id!);
      setSupplier(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleVerify = async () => {
    setVerifying(true);
    try {
      const updated = await verify_supplier_bank(id!);
      setSupplier(updated);
      setToast('Verification initiated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setVerifying(false);
    }
  };
  const openEditModal = () => {
    if (!supplier) return;
    setForm({ name: supplier.name, email: supplier.email, phone: supplier.phone || undefined, address: supplier.address || undefined, bank_account_number: supplier.bank_account_number, bank_routing_number: supplier.bank_routing_number, bank_name: supplier.bank_name || undefined });
    setShowEditModal(true);
  };
  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const updated = await update_supplier(id!, form);
      setSupplier(updated);
      setShowEditModal(false);
      setToast('Supplier updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const formatDateTime = (date: string) => new Date(date).toLocaleString();
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!supplier) return <div className="empty-state">Supplier not found</div>;
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title" style={{ marginTop: '1rem' }}>{supplier.name}</h1>
        </div>
        <span className={`status-pill status-${supplier.verification_status}`}>{supplier.verification_status}</span>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Name</div>
            <div className="detail-value">{supplier.name}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Email</div>
            <div className="detail-value">{supplier.email}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Phone</div>
            <div className="detail-value">{supplier.phone || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Address</div>
            <div className="detail-value">{supplier.address || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Bank Account Number</div>
            <div className="detail-value">{supplier.bank_account_number}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Bank Routing Number</div>
            <div className="detail-value">{supplier.bank_routing_number}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Bank Name</div>
            <div className="detail-value">{supplier.bank_name || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Verification Status</div>
            <div className="detail-value">{supplier.verification_status}</div>
          </div>
          {supplier.verification_date && (
            <div className="detail-item">
              <div className="detail-label">Verification Date</div>
              <div className="detail-value">{formatDateTime(supplier.verification_date)}</div>
            </div>
          )}
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{formatDateTime(supplier.created_at)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{formatDateTime(supplier.updated_at)}</div>
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
          {supplier.verification_status !== 'verified' && (
            <button className="btn btn-warning" onClick={handleVerify} disabled={verifying}>{verifying ? 'Verifying...' : 'Verify Bank Account'}</button>
          )}
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Supplier</h2>
              <button className="btn btn-icon" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="required">Name</label>
                  <input type="text" required maxLength={255} value={form.name || ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="required">Email</label>
                  <input type="email" required maxLength={255} value={form.email || ''} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label>Phone</label>
                  <input type="text" maxLength={20} value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label>Address</label>
                  <textarea maxLength={500} value={form.address || ''} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="required">Bank Account Number</label>
                  <input type="text" required maxLength={34} value={form.bank_account_number || ''} onChange={e => setForm(f => ({ ...f, bank_account_number: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="required">Bank Routing Number</label>
                  <input type="text" required maxLength={20} value={form.bank_routing_number || ''} onChange={e => setForm(f => ({ ...f, bank_routing_number: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label>Bank Name</label>
                  <input type="text" maxLength={255} value={form.bank_name || ''} onChange={e => setForm(f => ({ ...f, bank_name: e.target.value }))} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Update'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
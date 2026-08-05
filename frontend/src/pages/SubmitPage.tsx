import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_procurement_request, update_procurement_request, submit_procurement_request, list_vendors } from '../api-client';
import type { ProcurementRequestResponse, ProcurementRequestUpdate, VendorResponse } from '../types';
import { CATEGORY_OPTIONS, PRIORITY_OPTIONS } from '../types';
function formatCurrency(n: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
}
function formatDate(d: string): string {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function formatDateTime(d: string): string {
  return new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
function getStatusPill(status: string): string {
  const map: Record<string, string> = {
    draft: 'pill-gray', submitted: 'pill-blue', pending_approval: 'pill-yellow',
    approved: 'pill-green', rejected: 'pill-red', cancelled: 'pill-gray'
  };
  return map[status] || 'pill-gray';
}
function getPriorityPill(priority: string): string {
  const map: Record<string, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', urgent: 'pill-red' };
  return map[priority] || 'pill-gray';
}
export default function RequestDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<ProcurementRequestResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [vendors, setVendors] = useState<VendorResponse[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState<ProcurementRequestUpdate>({});
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_procurement_request(id);
        setItem(data);
        const vRes = await list_vendors({ status: 'active', page_size: 100 });
        setVendors(vRes.items);
      } catch (e) { setToast((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const openEdit = () => {
    if (!item) return;
    setForm({
      title: item.title, description: item.description || '', category: item.category,
      priority: item.priority, estimated_amount: item.estimated_amount, budget_code: item.budget_code,
      business_justification: item.business_justification, vendor_id: item.vendor_id, needed_by_date: item.needed_by_date
    });
    setShowEditModal(true);
  };
  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      const updated = await update_procurement_request(id, form);
      setItem(updated);
      setShowEditModal(false);
      setToast('Request updated');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleSubmit = async () => {
    if (!id || !window.confirm('Submit this request for approval?')) return;
    setSubmitting(true);
    try {
      const updated = await submit_procurement_request(id);
      setItem(updated);
      setToast('Request submitted for approval');
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!item) return <div className="empty-state">Request not found</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Request: {item.request_number}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          {item.status === 'draft' && (
            <>
              <button className="btn btn-primary" onClick={openEdit}>Edit</button>
              <button className="btn btn-success" onClick={handleSubmit} disabled={submitting}>
                {submitting ? 'Submitting...' : 'Submit for Approval'}
              </button>
            </>
          )}
        </div>
      </div>
      <div className="card">
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{item.title}</span>
          <span className={`pill ${getStatusPill(item.status)}`}>{item.status}</span>
        </div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Category</div>
              <div className="detail-value"><span className="pill pill-blue">{item.category}</span></div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Priority</div>
              <div className="detail-value"><span className={`pill ${getPriorityPill(item.priority)}`}>{item.priority}</span></div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Estimated Amount</div>
              <div className="detail-value">{formatCurrency(item.estimated_amount)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Budget Code</div>
              <div className="detail-value">{item.budget_code}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Requestor</div>
              <div className="detail-value">{item.requestor_name}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Email</div>
              <div className="detail-value">{item.requestor_email}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Department</div>
              <div className="detail-value">{item.department}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Vendor</div>
              <div className="detail-value">{item.vendor_name || 'Not specified'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Needed By</div>
              <div className="detail-value">{item.needed_by_date ? formatDate(item.needed_by_date) : 'Not specified'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Approval Level</div>
              <div className="detail-value">{item.approval_level || 'N/A'}</div>
            </div>
            <div className="detail-item detail-full">
              <div className="detail-label">Description</div>
              <div className="detail-value">{item.description || 'No description'}</div>
            </div>
            <div className="detail-item detail-full">
              <div className="detail-label">Business Justification</div>
              <div className="detail-value">{item.business_justification}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created</div>
              <div className="detail-value">{formatDateTime(item.created_at)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Updated</div>
              <div className="detail-value">{formatDateTime(item.updated_at)}</div>
            </div>
          </div>
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Request</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleUpdate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title</label>
                  <input className="form-input" value={form.title || ''} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Category</label>
                    <select className="form-select" value={form.category || ''} onChange={e => setForm(f => ({ ...f, category: e.target.value as typeof form.category }))}>
                      {CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Priority</label>
                    <select className="form-select" value={form.priority || ''} onChange={e => setForm(f => ({ ...f, priority: e.target.value as typeof form.priority }))}>
                      {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Estimated Amount</label>
                    <input type="number" step="0.01" className="form-input" value={form.estimated_amount || ''} onChange={e => setForm(f => ({ ...f, estimated_amount: parseFloat(e.target.value) || 0 }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Budget Code</label>
                    <input className="form-input" value={form.budget_code || ''} onChange={e => setForm(f => ({ ...f, budget_code: e.target.value }))} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Business Justification (min 50 chars)</label>
                  <textarea className="form-textarea" minLength={50} value={form.business_justification || ''} onChange={e => setForm(f => ({ ...f, business_justification: e.target.value }))} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Vendor</label>
                    <select className="form-select" value={form.vendor_id || ''} onChange={e => setForm(f => ({ ...f, vendor_id: e.target.value || null }))}>
                      <option value="">Select Vendor</option>
                      {vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Needed By Date</label>
                    <input type="date" className="form-input" value={form.needed_by_date || ''} onChange={e => setForm(f => ({ ...f, needed_by_date: e.target.value || null }))} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Update</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}
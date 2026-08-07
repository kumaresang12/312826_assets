import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_purchase_request, update_purchase_request, submit_purchase_request, approve_purchase_request, reject_purchase_request, list_cost_centers } from '../api-client';
import type { PurchaseRequestResponse, PurchaseRequestUpdate, ApprovalAction, CostCenterResponse, LineItemInput } from '../types';
import { REQUEST_TYPE_OPTIONS, PRIORITY_OPTIONS } from '../types';
const statusColor: Record<string, string> = { DRAFT: 'pill-gray', PENDING_APPROVAL: 'pill-yellow', APPROVED: 'pill-green', REJECTED: 'pill-red', CANCELLED: 'pill-gray' };
const priorityColor: Record<string, string> = { CRITICAL: 'pill-red', HIGH: 'pill-orange', MEDIUM: 'pill-yellow', LOW: 'pill-blue' };
const formatCurrency = (val: number) => `$${val.toFixed(2)}`;
export default function PurchaseRequestDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<PurchaseRequestResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [costCenters, setCostCenters] = useState<CostCenterResponse[]>([]);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showApprovalModal, setShowApprovalModal] = useState<'approve' | 'reject' | null>(null);
  const [editForm, setEditForm] = useState<PurchaseRequestUpdate>({});
  const [approvalForm, setApprovalForm] = useState<ApprovalAction>({ approver_name: '', comments: '' });
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [prRes, ccRes] = await Promise.all([get_purchase_request(id), list_cost_centers({ is_active: true, page_size: 100 })]);
        setItem(prRes);
        setCostCenters(ccRes.items);
      } catch (e) { showToast((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const openEdit = () => {
    if (!item) return;
    setEditForm({
      title: item.title, request_type: item.request_type, priority: item.priority,
      cost_center_id: item.cost_center_id, business_justification: item.business_justification,
      needed_by_date: item.needed_by_date || undefined,
      line_items: item.line_items.map(li => ({ description: li.description, category: li.category, quantity: li.quantity, unit_cost: li.unit_cost }))
    });
    setShowEditModal(true);
  };
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      const updated = await update_purchase_request(id, editForm);
      setItem(updated);
      setShowEditModal(false);
      showToast('Request updated');
    } catch (e) { showToast((e as Error).message); }
  };
  const handleSubmitForApproval = async () => {
    if (!id) return;
    setActionLoading('submit');
    try {
      const updated = await submit_purchase_request(id);
      setItem(updated);
      showToast('Submitted for approval');
    } catch (e) { showToast((e as Error).message); }
    finally { setActionLoading(null); }
  };
  const handleApproval = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !showApprovalModal) return;
    setActionLoading(showApprovalModal);
    try {
      const updated = showApprovalModal === 'approve' ? await approve_purchase_request(id, approvalForm) : await reject_purchase_request(id, approvalForm);
      setItem(updated);
      setShowApprovalModal(null);
      showToast(showApprovalModal === 'approve' ? 'Request approved' : 'Request rejected');
    } catch (e) { showToast((e as Error).message); }
    finally { setActionLoading(null); }
  };
  const addLineItem = () => setEditForm(f => ({ ...f, line_items: [...(f.line_items || []), { description: '', category: '', quantity: 1, unit_cost: 0 }] }));
  const removeLineItem = (idx: number) => setEditForm(f => ({ ...f, line_items: (f.line_items || []).filter((_, i) => i !== idx) }));
  const updateLineItem = (idx: number, field: keyof LineItemInput, value: string | number) => {
    setEditForm(f => ({ ...f, line_items: (f.line_items || []).map((li, i) => i === idx ? { ...li, [field]: value } : li) }));
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!item) return <div className="empty-state"><p>Request not found</p><button className="btn btn-primary" onClick={() => navigate('/purchase-requests')}>Back to List</button></div>;
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div className="detail-title">
          <button className="btn btn-secondary" onClick={() => navigate('/purchase-requests')}>← Back</button>
          <h1>{item.pr_number}</h1>
          <span className={`pill ${statusColor[item.status]}`}>{item.status}</span>
        </div>
        <div className="detail-actions">
          {item.status === 'DRAFT' && <button className="btn btn-primary" onClick={handleSubmitForApproval} disabled={actionLoading === 'submit'}>{actionLoading === 'submit' ? 'Submitting...' : 'Submit for Approval'}</button>}
          {item.status === 'PENDING_APPROVAL' && (
            <>
              <button className="btn btn-success" onClick={() => { setApprovalForm({ approver_name: '', comments: '' }); setShowApprovalModal('approve'); }}>Approve</button>
              <button className="btn btn-danger" onClick={() => { setApprovalForm({ approver_name: '', comments: '' }); setShowApprovalModal('reject'); }}>Reject</button>
            </>
          )}
          {item.status === 'APPROVED' && <button className="btn btn-primary" onClick={() => navigate('/purchase-orders')}>Create PO</button>}
          {item.status === 'DRAFT' && <button className="btn btn-secondary" onClick={openEdit}>Edit</button>}
        </div>
      </div>
      <div className="card">
        <h2 style={{ marginBottom: '1rem' }}>{item.title}</h2>
        <div className="detail-grid">
          <div className="detail-field"><label>Requester</label><p>{item.requester_name}</p></div>
          <div className="detail-field"><label>Email</label><p>{item.requester_email}</p></div>
          <div className="detail-field"><label>Department</label><p>{item.department}</p></div>
          <div className="detail-field"><label>Cost Center</label><p>{item.cost_center_code}</p></div>
          <div className="detail-field"><label>Type</label><p>{item.request_type}</p></div>
          <div className="detail-field"><label>Priority</label><p><span className={`pill ${priorityColor[item.priority]}`}>{item.priority}</span></p></div>
          <div className="detail-field"><label>Total Amount</label><p className="currency">{formatCurrency(item.total_amount)}</p></div>
          <div className="detail-field"><label>Needed By</label><p>{item.needed_by_date || '-'}</p></div>
        </div>
        <div className="detail-field"><label>Business Justification</label><p>{item.business_justification}</p></div>
        {item.approved_by && (
          <div className="detail-grid" style={{ marginTop: '1rem' }}>
            <div className="detail-field"><label>Approved By</label><p>{item.approved_by}</p></div>
            <div className="detail-field"><label>Approved At</label><p>{item.approved_at ? new Date(item.approved_at).toLocaleString() : '-'}</p></div>
            {item.approval_comments && <div className="detail-field" style={{ gridColumn: 'span 2' }}><label>Comments</label><p>{item.approval_comments}</p></div>}
          </div>
        )}
        <div className="detail-section">
          <h2>Line Items</h2>
          <table>
            <thead><tr><th>Description</th><th>Category</th><th>Qty</th><th>Unit Cost</th><th>Total</th></tr></thead>
            <tbody>
              {item.line_items.map(li => (
                <tr key={li.id}><td>{li.description}</td><td>{li.category}</td><td>{li.quantity}</td><td className="currency">{formatCurrency(li.unit_cost)}</td><td className="currency">{formatCurrency(li.total_cost)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Request</h2><button className="modal-close" onClick={() => setShowEditModal(false)}>×</button></div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label">Title</label><input className="form-input" value={editForm.title || ''} onChange={e => setEditForm(f => ({ ...f, title: e.target.value }))} /></div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group"><label className="form-label">Type</label><select className="form-select" value={editForm.request_type || ''} onChange={e => setEditForm(f => ({ ...f, request_type: e.target.value as typeof f.request_type }))}>{REQUEST_TYPE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
                  <div className="form-group"><label className="form-label">Priority</label><select className="form-select" value={editForm.priority || ''} onChange={e => setEditForm(f => ({ ...f, priority: e.target.value as typeof f.priority }))}>{PRIORITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group"><label className="form-label">Cost Center</label><select className="form-select" value={editForm.cost_center_id || ''} onChange={e => setEditForm(f => ({ ...f, cost_center_id: e.target.value }))}>{costCenters.map(cc => <option key={cc.id} value={cc.id}>{cc.code} - {cc.name}</option>)}</select></div>
                  <div className="form-group"><label className="form-label">Needed By</label><input className="form-input" type="date" value={editForm.needed_by_date || ''} onChange={e => setEditForm(f => ({ ...f, needed_by_date: e.target.value || undefined }))} /></div>
                </div>
                <div className="form-group"><label className="form-label">Business Justification</label><textarea className="form-textarea" value={editForm.business_justification || ''} onChange={e => setEditForm(f => ({ ...f, business_justification: e.target.value }))} /></div>
                <div className="form-group">
                  <label className="form-label">Line Items</label>
                  <div className="line-items-section">
                    {(editForm.line_items || []).map((li, idx) => (
                      <div key={idx} className="line-item">
                        <div className="form-group"><input className="form-input" placeholder="Description" value={li.description} onChange={e => updateLineItem(idx, 'description', e.target.value)} /></div>
                        <div className="form-group"><input className="form-input" placeholder="Category" value={li.category} onChange={e => updateLineItem(idx, 'category', e.target.value)} /></div>
                        <div className="form-group"><input className="form-input" type="number" min={1} value={li.quantity} onChange={e => updateLineItem(idx, 'quantity', Number(e.target.value))} /></div>
                        <div className="form-group"><input className="form-input" type="number" step="0.01" min={0.01} value={li.unit_cost} onChange={e => updateLineItem(idx, 'unit_cost', Number(e.target.value))} /></div>
                        <button type="button" className="icon-btn danger" onClick={() => removeLineItem(idx)} disabled={(editForm.line_items || []).length === 1}>🗑️</button>
                      </div>
                    ))}
                    <button type="button" className="btn btn-secondary btn-sm" onClick={addLineItem}>+ Add Item</button>
                  </div>
                </div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button type="submit" className="btn btn-primary">Update</button></div>
            </form>
          </div>
        </div>
      )}
      {showApprovalModal && (
        <div className="modal-overlay" onClick={() => setShowApprovalModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '400px' }}>
            <div className="modal-header"><h2 className="modal-title">{showApprovalModal === 'approve' ? 'Approve Request' : 'Reject Request'}</h2><button className="modal-close" onClick={() => setShowApprovalModal(null)}>×</button></div>
            <form onSubmit={handleApproval}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label">Your Name <span className="required">*</span></label><input className="form-input" required value={approvalForm.approver_name} onChange={e => setApprovalForm(f => ({ ...f, approver_name: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Comments</label><textarea className="form-textarea" value={approvalForm.comments || ''} onChange={e => setApprovalForm(f => ({ ...f, comments: e.target.value }))} /></div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowApprovalModal(null)}>Cancel</button>
                <button type="submit" className={`btn ${showApprovalModal === 'approve' ? 'btn-success' : 'btn-danger'}`} disabled={actionLoading !== null}>
                  {actionLoading ? 'Processing...' : showApprovalModal === 'approve' ? 'Approve' : 'Reject'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
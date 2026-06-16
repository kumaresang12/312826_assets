import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_claim, update_claim, submit_claim, add_claim_line_item, update_claim_line_item, delete_claim_line_item, create_payment } from '../api-client';
import type { ClaimDetailResponse, ClaimUpdate, ClaimLineItemCreate, ClaimLineItemUpdate, ClaimLineItemResponse, PaymentCreate, PaymentType, PaymentMethod } from '../types';
import { PAYMENT_TYPE_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types';
const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US');
const formatCurrency = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
export default function ClaimDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [claim, setClaim] = useState<ClaimDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [lineItemModalOpen, setLineItemModalOpen] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [editLineItem, setEditLineItem] = useState<ClaimLineItemResponse | null>(null);
  const [claimForm, setClaimForm] = useState<ClaimUpdate>({});
  const [lineItemForm, setLineItemForm] = useState<ClaimLineItemCreate>({ cpt_code: '', service_date: '', units: 1, charge_amount: 0 });
  const [paymentForm, setPaymentForm] = useState<PaymentCreate>({ claim_id: '', payment_type: 'insurance', amount: 0, payment_date: '' });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const loadClaim = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const c = await get_claim(id);
      setClaim(c);
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadClaim(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 5000); return () => clearTimeout(t); } }, [toast]);
  const openEditModal = () => {
    if (!claim) return;
    setClaimForm({
      service_date: claim.service_date, service_end_date: claim.service_end_date,
      provider_npi: claim.provider_npi, provider_name: claim.provider_name,
      facility_npi: claim.facility_npi, facility_name: claim.facility_name,
      place_of_service_code: claim.place_of_service_code, primary_diagnosis_code: claim.primary_diagnosis_code,
      notes: claim.notes
    });
    setEditModalOpen(true);
  };
  const handleUpdateClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSubmitting(true);
    try {
      await update_claim(id, claimForm);
      loadClaim();
      setEditModalOpen(false);
      setToast({ type: 'success', message: 'Claim updated successfully' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSubmitting(false);
    }
  };
  const handleSubmitClaim = async () => {
    if (!id || !window.confirm('Submit claim for processing? This will generate an X12 837 transaction.')) return;
    setSubmitting(true);
    try {
      await submit_claim(id);
      loadClaim();
      setToast({ type: 'success', message: 'Claim submitted successfully' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSubmitting(false);
    }
  };
  const openLineItemModal = (item?: ClaimLineItemResponse) => {
    if (item) {
      setEditLineItem(item);
      setLineItemForm({ cpt_code: item.cpt_code, cpt_description: item.cpt_description, service_date: item.service_date, units: item.units, charge_amount: item.charge_amount, modifier_codes: item.modifier_codes, diagnosis_pointers: item.diagnosis_pointers });
    } else {
      setEditLineItem(null);
      setLineItemForm({ cpt_code: '', service_date: claim?.service_date || '', units: 1, charge_amount: 0 });
    }
    setLineItemModalOpen(true);
  };
  const handleLineItemSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSubmitting(true);
    try {
      if (editLineItem) {
        await update_claim_line_item(id, editLineItem.id, lineItemForm as ClaimLineItemUpdate);
      } else {
        await add_claim_line_item(id, lineItemForm);
      }
      loadClaim();
      setLineItemModalOpen(false);
      setToast({ type: 'success', message: editLineItem ? 'Line item updated' : 'Line item added' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSubmitting(false);
    }
  };
  const handleDeleteLineItem = async (lineItemId: string) => {
    if (!id || !window.confirm('Are you sure you want to delete this line item?')) return;
    try {
      await delete_claim_line_item(id, lineItemId);
      loadClaim();
      setToast({ type: 'success', message: 'Line item deleted' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    }
  };
  const openPaymentModal = () => {
    if (!claim) return;
    setPaymentForm({ claim_id: claim.id, payment_type: 'insurance', amount: 0, payment_date: new Date().toISOString().split('T')[0] });
    setPaymentModalOpen(true);
  };
  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await create_payment(paymentForm);
      loadClaim();
      setPaymentModalOpen(false);
      setToast({ type: 'success', message: 'Payment recorded' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSubmitting(false);
    }
  };
  const getStatusPill = (status: string) => {
    const map: Record<string, string> = { draft: 'pill-gray', submitted: 'pill-blue', accepted: 'pill-cyan', rejected: 'pill-danger', paid: 'pill-success', denied: 'pill-danger', appealed: 'pill-orange' };
    return <span className={`pill ${map[status] || 'pill-gray'}`}>{status}</span>;
  };
  const getPaymentStatusPill = (status: string) => {
    const map: Record<string, string> = { pending: 'pill-warning', posted: 'pill-blue', reconciled: 'pill-success', disputed: 'pill-danger' };
    return <span className={`pill ${map[status] || 'pill-gray'}`}>{status}</span>;
  };
  const getDenialStatusPill = (status: string) => {
    const map: Record<string, string> = { open: 'pill-danger', under_review: 'pill-warning', appealed: 'pill-orange', resolved: 'pill-success', written_off: 'pill-gray' };
    return <span className={`pill ${map[status] || 'pill-gray'}`}>{status}</span>;
  };
  if (loading) {
    return <div style={{ display: 'flex', justifyContent: 'center', padding: '60px' }}><div className="loading-spinner" /></div>;
  }
  if (!claim) {
    return <div className="empty-state"><div className="empty-state-title">Claim not found</div><button className="btn btn-primary" onClick={() => navigate('/claims')}>Back to Claims</button></div>;
  }
  const isDraft = claim.status === 'draft';
  return (
    <div>
      {toast && <div className="toast-container"><div className={`toast toast-${toast.type}`}>{toast.message}</div></div>}
      <div className="detail-header">
        <div className="detail-title-row">
          <button className="btn btn-icon" onClick={() => navigate(-1)}>←</button>
          <h2 className="detail-title">Claim {claim.claim_number}</h2>
          {getStatusPill(claim.status)}
        </div>
        <div className="detail-actions">
          {isDraft && <button className="btn btn-secondary" onClick={openEditModal}>Edit Claim</button>}
          {isDraft && <button className="btn btn-success" onClick={handleSubmitClaim} disabled={submitting}>{submitting ? <span className="loading-spinner" /> : 'Submit Claim'}</button>}
          <button className="btn btn-primary" onClick={openPaymentModal}>Add Payment</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <div className="detail-section-title">Claim Information</div>
          <div className="detail-row"><span className="detail-label">Claim Number</span><span className="detail-value">{claim.claim_number}</span></div>
          <div className="detail-row"><span className="detail-label">Service Date</span><span className="detail-value">{formatDate(claim.service_date)}{claim.service_end_date ? ` - ${formatDate(claim.service_end_date)}` : ''}</span></div>
          <div className="detail-row"><span className="detail-label">Place of Service</span><span className="detail-value">{claim.place_of_service_code}</span></div>
          <div className="detail-row"><span className="detail-label">Primary Dx</span><span className="detail-value">{claim.primary_diagnosis_code || '—'}</span></div>
          {claim.submitted_at && <div className="detail-row"><span className="detail-label">Submitted</span><span className="detail-value">{new Date(claim.submitted_at).toLocaleString()}</span></div>}
        </div>
        <div className="detail-section">
          <div className="detail-section-title">Patient Information</div>
          <div className="detail-row"><span className="detail-label">Patient</span><span className="detail-value link" onClick={() => navigate(`/patients/${claim.patient_id}`)}>{claim.patient_name}</span></div>
          <div className="detail-row"><span className="detail-label">MRN</span><span className="detail-value">{claim.patient_mrn}</span></div>
          <div className="detail-row"><span className="detail-label">Insurance Payer</span><span className="detail-value">{claim.patient_insurance_payer || '—'}</span></div>
          <div className="detail-row"><span className="detail-label">Member ID</span><span className="detail-value">{claim.patient_member_id || '—'}</span></div>
        </div>
        <div className="detail-section">
          <div className="detail-section-title">Provider Information</div>
          <div className="detail-row"><span className="detail-label">Provider NPI</span><span className="detail-value">{claim.provider_npi}</span></div>
          <div className="detail-row"><span className="detail-label">Provider Name</span><span className="detail-value">{claim.provider_name || '—'}</span></div>
          <div className="detail-row"><span className="detail-label">Facility NPI</span><span className="detail-value">{claim.facility_npi}</span></div>
          <div className="detail-row"><span className="detail-label">Facility Name</span><span className="detail-value">{claim.facility_name || '—'}</span></div>
        </div>
        <div className="detail-section">
          <div className="detail-section-title">Financial Summary</div>
          <div className="detail-row"><span className="detail-label">Total Charged</span><span className="detail-value amount">{formatCurrency(claim.total_charge_amount)}</span></div>
          <div className="detail-row"><span className="detail-label">Total Allowed</span><span className="detail-value amount">{formatCurrency(claim.total_allowed_amount)}</span></div>
          <div className="detail-row"><span className="detail-label">Total Paid</span><span className="detail-value amount amount-positive">{formatCurrency(claim.total_paid_amount)}</span></div>
          <div className="detail-row"><span className="detail-label">Patient Responsibility</span><span className="detail-value amount">{formatCurrency(claim.patient_responsibility)}</span></div>
          <div className="detail-row"><span className="detail-label">Balance</span><span className="detail-value amount amount-negative">{formatCurrency(claim.total_charge_amount - claim.total_paid_amount)}</span></div>
        </div>
      </div>
      <div className="card" style={{ marginTop: '24px' }}>
        <div className="card-header">
          <h3 className="card-title">Line Items</h3>
          {isDraft && <button className="btn btn-sm btn-primary" onClick={() => openLineItemModal()}>+ Add Line Item</button>}
        </div>
        {claim.line_items.length === 0 ? (
          <div className="empty-state"><div className="empty-state-title">No line items</div></div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead><tr><th>Line #</th><th>CPT Code</th><th>Description</th><th>Service Date</th><th>Units</th><th>Charge</th><th>Allowed</th><th>Paid</th><th>Actions</th></tr></thead>
              <tbody>
                {claim.line_items.map(li => (
                  <tr key={li.id}>
                    <td>{li.line_number}</td>
                    <td>{li.cpt_code}</td>
                    <td>{li.cpt_description || '—'}</td>
                    <td>{formatDate(li.service_date)}</td>
                    <td>{li.units}</td>
                    <td className="amount">{formatCurrency(li.charge_amount)}</td>
                    <td className="amount">{formatCurrency(li.allowed_amount)}</td>
                    <td className="amount amount-positive">{formatCurrency(li.paid_amount)}</td>
                    <td>
                      <div className="table-actions">
                        {isDraft && <button className="btn btn-sm btn-icon" onClick={() => openLineItemModal(li)}>✏️</button>}
                        {isDraft && <button className="btn btn-sm btn-icon" onClick={() => handleDeleteLineItem(li.id)}>🗑️</button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <div className="card" style={{ marginTop: '24px' }}>
        <div className="card-header"><h3 className="card-title">Payments</h3></div>
        {claim.payments.length === 0 ? (
          <div className="empty-state"><div className="empty-state-title">No payments recorded</div></div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead><tr><th>Reference</th><th>Type</th><th>Amount</th><th>Date</th><th>Method</th><th>Status</th></tr></thead>
              <tbody>
                {claim.payments.map(p => (
                  <tr key={p.id}>
                    <td>{p.payment_reference}</td>
                    <td>{p.payment_type}</td>
                    <td className="amount amount-positive">{formatCurrency(p.amount)}</td>
                    <td>{formatDate(p.payment_date)}</td>
                    <td>{p.payment_method || '—'}</td>
                    <td>{getPaymentStatusPill(p.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {claim.denials.length > 0 && (
        <div className="card" style={{ marginTop: '24px' }}>
          <div className="card-header"><h3 className="card-title">Denials</h3></div>
          <div className="table-container">
            <table className="table">
              <thead><tr><th>Code</th><th>Reason</th><th>Amount</th><th>Date</th><th>Status</th><th>Appeal Deadline</th></tr></thead>
              <tbody>
                {claim.denials.map(d => (
                  <tr key={d.id}>
                    <td>{d.denial_code}</td>
                    <td>{d.denial_reason}</td>
                    <td className="amount amount-negative">{formatCurrency(d.denied_amount)}</td>
                    <td>{formatDate(d.denial_date)}</td>
                    <td>{getDenialStatusPill(d.status)}</td>
                    <td>{d.appeal_deadline ? <span className={d.days_until_appeal_deadline !== undefined && d.days_until_appeal_deadline < 7 ? 'urgent-text' : d.days_until_appeal_deadline !== undefined && d.days_until_appeal_deadline < 14 ? 'warning-text' : ''}>{formatDate(d.appeal_deadline)} ({d.days_until_appeal_deadline}d)</span> : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {editModalOpen && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit Claim</h3><button className="modal-close" onClick={() => setEditModalOpen(false)}>×</button></div>
            <form onSubmit={handleUpdateClaim}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group"><label className="form-label">Service Date</label><input type="date" className="form-input" value={claimForm.service_date || ''} onChange={e => setClaimForm({ ...claimForm, service_date: e.target.value })} /></div>
                  <div className="form-group"><label className="form-label">Service End Date</label><input type="date" className="form-input" value={claimForm.service_end_date || ''} onChange={e => setClaimForm({ ...claimForm, service_end_date: e.target.value || undefined })} /></div>
                </div>
                <div className="form-row">
                  <div className="form-group"><label className="form-label">Provider NPI</label><input type="text" className="form-input" maxLength={10} value={claimForm.provider_npi || ''} onChange={e => setClaimForm({ ...claimForm, provider_npi: e.target.value })} /></div>
                  <div className="form-group"><label className="form-label">Provider Name</label><input type="text" className="form-input" value={claimForm.provider_name || ''} onChange={e => setClaimForm({ ...claimForm, provider_name: e.target.value })} /></div>
                </div>
                <div className="form-row">
                  <div className="form-group"><label className="form-label">Facility NPI</label><input type="text" className="form-input" maxLength={10} value={claimForm.facility_npi || ''} onChange={e => setClaimForm({ ...claimForm, facility_npi: e.target.value })} /></div>
                  <div className="form-group"><label className="form-label">Facility Name</label><input type="text" className="form-input" value={claimForm.facility_name || ''} onChange={e => setClaimForm({ ...claimForm, facility_name: e.target.value })} /></div>
                </div>
                <div className="form-row">
                  <div className="form-group"><label className="form-label">Place of Service</label><input type="text" className="form-input" maxLength={2} value={claimForm.place_of_service_code || ''} onChange={e => setClaimForm({ ...claimForm, place_of_service_code: e.target.value })} /></div>
                  <div className="form-group"><label className="form-label">Primary Dx</label><input type="text" className="form-input" maxLength={10} value={claimForm.primary_diagnosis_code || ''} onChange={e => setClaimForm({ ...claimForm, primary_diagnosis_code: e.target.value })} /></div>
                </div>
                <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={claimForm.notes || ''} onChange={e => setClaimForm({ ...claimForm, notes: e.target.value })} /></div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? <span className="loading-spinner" /> : 'Update'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {lineItemModalOpen && (
        <div className="modal-overlay" onClick={() => setLineItemModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">{editLineItem ? 'Edit Line Item' : 'Add Line Item'}</h3><button className="modal-close" onClick={() => setLineItemModalOpen(false)}>×</button></div>
            <form onSubmit={handleLineItemSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group"><label className="form-label">CPT Code <span className="required">*</span></label><input type="text" className="form-input" required maxLength={10} value={lineItemForm.cpt_code} onChange={e => setLineItemForm({ ...lineItemForm, cpt_code: e.target.value })} /></div>
                  <div className="form-group"><label className="form-label">Service Date <span className="required">*</span></label><input type="date" className="form-input" required value={lineItemForm.service_date} onChange={e => setLineItemForm({ ...lineItemForm, service_date: e.target.value })} /></div>
                </div>
                <div className="form-group"><label className="form-label">Description</label><input type="text" className="form-input" value={lineItemForm.cpt_description || ''} onChange={e => setLineItemForm({ ...lineItemForm, cpt_description: e.target.value })} /></div>
                <div className="form-row">
                  <div className="form-group"><label className="form-label">Units <span className="required">*</span></label><input type="number" className="form-input" required min={1} value={lineItemForm.units} onChange={e => setLineItemForm({ ...lineItemForm, units: Number(e.target.value) })} /></div>
                  <div className="form-group"><label className="form-label">Charge Amount <span className="required">*</span></label><input type="number" className="form-input" required min={0} step="0.01" value={lineItemForm.charge_amount} onChange={e => setLineItemForm({ ...lineItemForm, charge_amount: Number(e.target.value) })} /></div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setLineItemModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? <span className="loading-spinner" /> : editLineItem ? 'Update' : 'Add'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {paymentModalOpen && (
        <div className="modal-overlay" onClick={() => setPaymentModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Record Payment</h3><button className="modal-close" onClick={() => setPaymentModalOpen(false)}>×</button></div>
            <form onSubmit={handlePaymentSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group"><label className="form-label">Payment Type <span className="required">*</span></label><select className="form-select" required value={paymentForm.payment_type} onChange={e => setPaymentForm({ ...paymentForm, payment_type: e.target.value as PaymentType })}>{PAYMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}</select></div>
                  <div className="form-group"><label className="form-label">Amount <span className="required">*</span></label><input type="number" className="form-input" required min={0} step="0.01" value={paymentForm.amount} onChange={e => setPaymentForm({ ...paymentForm, amount: Number(e.target.value) })} /></div>
                </div>
                <div className="form-row">
                  <div className="form-group"><label className="form-label">Payment Date <span className="required">*</span></label><input type="date" className="form-input" required value={paymentForm.payment_date} onChange={e => setPaymentForm({ ...paymentForm, payment_date: e.target.value })} /></div>
                  <div className="form-group"><label className="form-label">Method</label><select className="form-select" value={paymentForm.payment_method || ''} onChange={e => setPaymentForm({ ...paymentForm, payment_method: e.target.value as PaymentMethod || undefined })}><option value="">Select...</option>{PAYMENT_METHOD_OPTIONS.map(m => <option key={m} value={m}>{m.replace('_', ' ').toUpperCase()}</option>)}</select></div>
                </div>
                <div className="form-group"><label className="form-label">Check Number</label><input type="text" className="form-input" value={paymentForm.check_number || ''} onChange={e => setPaymentForm({ ...paymentForm, check_number: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={paymentForm.notes || ''} onChange={e => setPaymentForm({ ...paymentForm, notes: e.target.value })} /></div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setPaymentModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? <span className="loading-spinner" /> : 'Record Payment'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
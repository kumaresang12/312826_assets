import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_claim, update_claim, submit_claim, create_claim_line_item, update_claim_line_item, delete_claim_line_item, create_payment, list_insurance_payers, list_claims } from '../api-client';
import { PAYMENT_TYPE_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types';
import type { ClaimDetailResponse, ClaimUpdate, ClaimLineItemCreate, ClaimLineItemUpdate, PaymentCreate, InsurancePayerResponse, ClaimResponse } from '../types';
const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US');
const formatCurrency = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
const ClaimDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [claim, setClaim] = useState<ClaimDetailResponse | null>(null);
  const [payers, setPayers] = useState<InsurancePayerResponse[]>([]);
  const [claims, setClaims] = useState<ClaimResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [lineItemModalOpen, setLineItemModalOpen] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [editingLineItem, setEditingLineItem] = useState<ClaimDetailResponse['line_items'][0] | null>(null);
  const [claimForm, setClaimForm] = useState<ClaimUpdate>({});
  const [diagnosisInput, setDiagnosisInput] = useState('');
  const [lineItemForm, setLineItemForm] = useState<ClaimLineItemCreate>({ cpt_code: '', units: 1, unit_charge: 0 });
  const [diagnosisPointerInput, setDiagnosisPointerInput] = useState('');
  const [paymentForm, setPaymentForm] = useState<PaymentCreate>({ claim_id: '', amount: 0, payment_date: '', payment_type: 'insurance' });
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [claimRes, payersRes, claimsRes] = await Promise.all([
        get_claim(id),
        list_insurance_payers({ page_size: 100 }),
        list_claims({ page_size: 100 })
      ]);
      setClaim(claimRes);
      setPayers(payersRes.items);
      setClaims(claimsRes.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openEditModal = () => {
    if (!claim) return;
    setClaimForm({
      service_date: claim.service_date,
      service_end_date: claim.service_end_date || undefined,
      place_of_service: claim.place_of_service,
      diagnosis_codes: claim.diagnosis_codes,
      referring_provider_npi: claim.referring_provider_npi || undefined,
      rendering_provider_npi: claim.rendering_provider_npi || undefined,
      notes: claim.notes || undefined
    });
    setDiagnosisInput(claim.diagnosis_codes.join(', '));
    setEditModalOpen(true);
  };
  const handleClaimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSubmitting(true);
    const codes = diagnosisInput.split(',').map(c => c.trim()).filter(c => c);
    try {
      await update_claim(id, { ...claimForm, diagnosis_codes: codes });
      setToast({ type: 'success', message: 'Claim updated successfully' });
      setEditModalOpen(false);
      loadData();
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSubmitting(false);
    }
  };
  const handleSubmitClaim = async () => {
    if (!id || !claim) return;
    if (!window.confirm('Submit this claim to the clearinghouse?')) return;
    setSubmitting(true);
    try {
      await submit_claim(id);
      setToast({ type: 'success', message: 'Claim submitted successfully' });
      loadData();
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSubmitting(false);
    }
  };
  const openLineItemModal = (lineItem?: ClaimDetailResponse['line_items'][0]) => {
    setEditingLineItem(lineItem || null);
    if (lineItem) {
      setLineItemForm({
        cpt_code: lineItem.cpt_code,
        modifier_codes: lineItem.modifier_codes,
        description: lineItem.description,
        units: lineItem.units,
        unit_charge: lineItem.unit_charge,
        diagnosis_pointer: lineItem.diagnosis_pointer
      });
      setDiagnosisPointerInput(lineItem.diagnosis_pointer.join(', '));
    } else {
      setLineItemForm({ cpt_code: '', units: 1, unit_charge: 0 });
      setDiagnosisPointerInput('1');
    }
    setLineItemModalOpen(true);
  };
  const handleLineItemSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSubmitting(true);
    const pointers = diagnosisPointerInput.split(',').map(p => parseInt(p.trim())).filter(p => !isNaN(p));
    try {
      if (editingLineItem) {
        const updateData: ClaimLineItemUpdate = { ...lineItemForm, diagnosis_pointer: pointers };
        await update_claim_line_item(id, editingLineItem.id, updateData);
        setToast({ type: 'success', message: 'Line item updated' });
      } else {
        await create_claim_line_item(id, { ...lineItemForm, diagnosis_pointer: pointers });
        setToast({ type: 'success', message: 'Line item added' });
      }
      setLineItemModalOpen(false);
      loadData();
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSubmitting(false);
    }
  };
  const handleDeleteLineItem = async (lineItemId: string) => {
    if (!id) return;
    if (!window.confirm('Delete this line item?')) return;
    try {
      await delete_claim_line_item(id, lineItemId);
      setToast({ type: 'success', message: 'Line item deleted' });
      loadData();
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    }
  };
  const openPaymentModal = () => {
    if (!id) return;
    setPaymentForm({ claim_id: id, amount: 0, payment_date: new Date().toISOString().split('T')[0], payment_type: 'insurance' });
    setPaymentModalOpen(true);
  };
  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await create_payment(paymentForm);
      setToast({ type: 'success', message: 'Payment recorded' });
      setPaymentModalOpen(false);
      loadData();
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSubmitting(false);
    }
  };
  if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!claim) return <div className="error-message">Claim not found</div>;
  return (
    <div className="detail-page">
      <button className="back-btn" onClick={() => navigate(-1)}>
        <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
        Back to Claims
      </button>
      <div className="detail-header">
        <div className="detail-title-group">
          <h1 className="page-title">Claim {claim.claim_number}</h1>
          <span className={`pill ${claim.status}`}>{claim.status}</span>
        </div>
        <div className="detail-actions">
          {claim.status === 'draft' && (
            <>
              <button className="btn btn-secondary" onClick={openEditModal}>Edit Claim</button>
              <button className="btn btn-primary" onClick={handleSubmitClaim} disabled={submitting}>
                {submitting ? 'Submitting...' : 'Submit Claim'}
              </button>
            </>
          )}
          <button className="btn btn-secondary" onClick={openPaymentModal}>Record Payment</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: '16px' }}>Claim Information</h3>
          <div className="detail-row"><span className="detail-label">Claim Number</span><span className="detail-value">{claim.claim_number}</span></div>
          <div className="detail-row"><span className="detail-label">Service Date</span><span className="detail-value">{formatDate(claim.service_date)}</span></div>
          <div className="detail-row"><span className="detail-label">Service End Date</span><span className="detail-value">{claim.service_end_date ? formatDate(claim.service_end_date) : '—'}</span></div>
          <div className="detail-row"><span className="detail-label">Place of Service</span><span className="detail-value">{claim.place_of_service}</span></div>
          <div className="detail-row"><span className="detail-label">Diagnosis Codes</span><span className="detail-value">{claim.diagnosis_codes.join(', ')}</span></div>
          <div className="detail-row"><span className="detail-label">Referring Provider NPI</span><span className="detail-value">{claim.referring_provider_npi || '—'}</span></div>
          <div className="detail-row"><span className="detail-label">Rendering Provider NPI</span><span className="detail-value">{claim.rendering_provider_npi || '—'}</span></div>
          <div className="detail-row"><span className="detail-label">Notes</span><span className="detail-value">{claim.notes || '—'}</span></div>
        </div>
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: '16px' }}>Financial Summary</h3>
          <div className="detail-row"><span className="detail-label">Billed Amount</span><span className="detail-value currency">{formatCurrency(claim.billed_amount)}</span></div>
          <div className="detail-row"><span className="detail-label">Allowed Amount</span><span className="detail-value currency">{claim.allowed_amount ? formatCurrency(claim.allowed_amount) : '—'}</span></div>
          <div className="detail-row"><span className="detail-label">Paid Amount</span><span className="detail-value currency">{formatCurrency(claim.paid_amount)}</span></div>
          <div className="detail-row"><span className="detail-label">Patient Responsibility</span><span className="detail-value currency">{formatCurrency(claim.patient_responsibility)}</span></div>
          <div className="detail-row"><span className="detail-label">Balance Due</span><span className="detail-value currency">{formatCurrency(claim.billed_amount - claim.paid_amount)}</span></div>
        </div>
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: '16px' }}>Patient Information</h3>
          <div className="detail-row"><span className="detail-label">Name</span><span className="detail-value">{claim.patient_name}</span></div>
          <div className="detail-row"><span className="detail-label">Date of Birth</span><span className="detail-value">{formatDate(claim.patient_dob)}</span></div>
          <div className="detail-row"><span className="detail-label">Member ID</span><span className="detail-value">{claim.patient_insurance_member_id || '—'}</span></div>
        </div>
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: '16px' }}>Payer Information</h3>
          <div className="detail-row"><span className="detail-label">Payer Name</span><span className="detail-value">{claim.payer_name}</span></div>
          <div className="detail-row"><span className="detail-label">Submitted At</span><span className="detail-value">{claim.submitted_at ? formatDate(claim.submitted_at) : '—'}</span></div>
        </div>
      </div>
      <div className="detail-section">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Line Items</h3>
            {claim.status === 'draft' && (
              <button className="btn btn-primary btn-sm" onClick={() => openLineItemModal()}>
                <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                Add Line Item
              </button>
            )}
          </div>
          <div className="table-container" style={{ border: 'none' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>CPT Code</th>
                  <th>Description</th>
                  <th>Units</th>
                  <th>Unit Charge</th>
                  <th>Total</th>
                  <th>Paid</th>
                  {claim.status === 'draft' && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {claim.line_items.length === 0 ? (
                  <tr><td colSpan={claim.status === 'draft' ? 8 : 7}><div className="empty-state">No line items</div></td></tr>
                ) : (
                  claim.line_items.map(item => (
                    <tr key={item.id}>
                      <td>{item.line_number}</td>
                      <td>{item.cpt_code}{item.modifier_codes.length > 0 && ` (${item.modifier_codes.join(', ')})`}</td>
                      <td>{item.description || '—'}</td>
                      <td>{item.units}</td>
                      <td className="currency">{formatCurrency(item.unit_charge)}</td>
                      <td className="currency">{formatCurrency(item.total_charge)}</td>
                      <td className="currency">{formatCurrency(item.paid_amount)}</td>
                      {claim.status === 'draft' && (
                        <td>
                          <div className="actions-cell">
                            <button className="action-btn" onClick={() => openLineItemModal(item)}>
                              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                            </button>
                            <button className="action-btn danger" onClick={() => handleDeleteLineItem(item.id)}>
                              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <div className="detail-grid">
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: '16px' }}>Submission History</h3>
          <div className="table-container" style={{ border: 'none' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Tracking #</th>
                  <th>Status</th>
                  <th>Submitted</th>
                </tr>
              </thead>
              <tbody>
                {claim.submission_history.length === 0 ? (
                  <tr><td colSpan={4}><div className="empty-state">No submissions yet</div></td></tr>
                ) : (
                  claim.submission_history.map(sub => (
                    <tr key={sub.id}>
                      <td style={{ textTransform: 'capitalize' }}>{sub.submission_type}</td>
                      <td>{sub.tracking_number}</td>
                      <td><span className={`pill ${sub.status}`}>{sub.status}</span></td>
                      <td>{formatDate(sub.submitted_at)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: '16px' }}>Payments</h3>
          <div className="table-container" style={{ border: 'none' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Method</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {claim.payments.length === 0 ? (
                  <tr><td colSpan={4}><div className="empty-state">No payments recorded</div></td></tr>
                ) : (
                  claim.payments.map(pmt => (
                    <tr key={pmt.id}>
                      <td>{formatDate(pmt.payment_date)}</td>
                      <td><span className={`pill ${pmt.payment_type}`}>{pmt.payment_type}</span></td>
                      <td style={{ textTransform: 'uppercase' }}>{pmt.payment_method}</td>
                      <td className="currency">{formatCurrency(pmt.amount)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      {editModalOpen && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Claim</h2>
              <button className="modal-close" onClick={() => setEditModalOpen(false)}>
                <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <form onSubmit={handleClaimSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Service Date</label>
                    <input type="date" className="form-input" value={claimForm.service_date || ''} onChange={e => setClaimForm(f => ({ ...f, service_date: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Service End Date</label>
                    <input type="date" className="form-input" value={claimForm.service_end_date || ''} onChange={e => setClaimForm(f => ({ ...f, service_end_date: e.target.value || undefined }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Place of Service</label>
                    <input type="text" className="form-input" value={claimForm.place_of_service || ''} onChange={e => setClaimForm(f => ({ ...f, place_of_service: e.target.value }))} maxLength={2} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Referring Provider NPI</label>
                    <input type="text" className="form-input" value={claimForm.referring_provider_npi || ''} onChange={e => setClaimForm(f => ({ ...f, referring_provider_npi: e.target.value }))} maxLength={10} />
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Diagnosis Codes</label>
                    <input type="text" className="form-input" value={diagnosisInput} onChange={e => setDiagnosisInput(e.target.value)} placeholder="Comma-separated codes" />
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Rendering Provider NPI</label>
                    <input type="text" className="form-input" value={claimForm.rendering_provider_npi || ''} onChange={e => setClaimForm(f => ({ ...f, rendering_provider_npi: e.target.value }))} maxLength={10} />
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Notes</label>
                    <textarea className="form-textarea" value={claimForm.notes || ''} onChange={e => setClaimForm(f => ({ ...f, notes: e.target.value }))} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save Changes'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {lineItemModalOpen && (
        <div className="modal-overlay" onClick={() => setLineItemModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingLineItem ? 'Edit Line Item' : 'Add Line Item'}</h2>
              <button className="modal-close" onClick={() => setLineItemModalOpen(false)}>
                <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <form onSubmit={handleLineItemSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">CPT Code<span className="required">*</span></label>
                    <input type="text" className="form-input" value={lineItemForm.cpt_code} onChange={e => setLineItemForm(f => ({ ...f, cpt_code: e.target.value }))} maxLength={5} minLength={5} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Modifiers</label>
                    <input type="text" className="form-input" value={lineItemForm.modifier_codes?.join(', ') || ''} onChange={e => setLineItemForm(f => ({ ...f, modifier_codes: e.target.value.split(',').map(m => m.trim()).filter(m => m) }))} placeholder="e.g., 25, 59" />
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Description</label>
                    <input type="text" className="form-input" value={lineItemForm.description || ''} onChange={e => setLineItemForm(f => ({ ...f, description: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Units<span className="required">*</span></label>
                    <input type="number" className="form-input" value={lineItemForm.units} onChange={e => setLineItemForm(f => ({ ...f, units: parseFloat(e.target.value) || 0 }))} step="0.01" min="0.01" required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Unit Charge<span className="required">*</span></label>
                    <input type="number" className="form-input" value={lineItemForm.unit_charge} onChange={e => setLineItemForm(f => ({ ...f, unit_charge: parseFloat(e.target.value) || 0 }))} step="0.01" min="0" required />
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Diagnosis Pointer<span className="required">*</span></label>
                    <input type="text" className="form-input" value={diagnosisPointerInput} onChange={e => setDiagnosisPointerInput(e.target.value)} placeholder="e.g., 1, 2" required />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setLineItemModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save Line Item'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {paymentModalOpen && (
        <div className="modal-overlay" onClick={() => setPaymentModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Record Payment</h2>
              <button className="modal-close" onClick={() => setPaymentModalOpen(false)}>
                <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <form onSubmit={handlePaymentSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Amount<span className="required">*</span></label>
                    <input type="number" className="form-input" value={paymentForm.amount} onChange={e => setPaymentForm(f => ({ ...f, amount: parseFloat(e.target.value) || 0 }))} step="0.01" min="0" required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Payment Date<span className="required">*</span></label>
                    <input type="date" className="form-input" value={paymentForm.payment_date} onChange={e => setPaymentForm(f => ({ ...f, payment_date: e.target.value }))} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Payment Type<span className="required">*</span></label>
                    <select className="form-select" value={paymentForm.payment_type} onChange={e => setPaymentForm(f => ({ ...f, payment_type: e.target.value as PaymentCreate['payment_type'] }))} required>
                      {PAYMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Payment Method</label>
                    <select className="form-select" value={paymentForm.payment_method || ''} onChange={e => setPaymentForm(f => ({ ...f, payment_method: e.target.value as PaymentCreate['payment_method'] || undefined }))}>
                      <option value="">Select Method</option>
                      {PAYMENT_METHOD_OPTIONS.map(m => <option key={m} value={m}>{m.toUpperCase()}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Check Number</label>
                    <input type="text" className="form-input" value={paymentForm.check_number || ''} onChange={e => setPaymentForm(f => ({ ...f, check_number: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Reference Number</label>
                    <input type="text" className="form-input" value={paymentForm.reference_number || ''} onChange={e => setPaymentForm(f => ({ ...f, reference_number: e.target.value }))} />
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Payer</label>
                    <select className="form-select" value={paymentForm.payer_id || ''} onChange={e => setPaymentForm(f => ({ ...f, payer_id: e.target.value || undefined }))}>
                      <option value="">Select Payer</option>
                      {payers.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Notes</label>
                    <textarea className="form-textarea" value={paymentForm.notes || ''} onChange={e => setPaymentForm(f => ({ ...f, notes: e.target.value }))} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setPaymentModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Record Payment'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
};
export default ClaimDetailPage;
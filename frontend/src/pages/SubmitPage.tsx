import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  get_claim, update_claim, submit_claim,
  list_claim_line_items, create_claim_line_item, update_claim_line_item, delete_claim_line_item
} from '../api-client';
import type { Claim, ClaimUpdate, ClaimLineItem, ClaimLineItemCreate, ClaimLineItemUpdate, ClaimStatus } from '../types';

export default function ClaimDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [claim, setClaim] = useState<Claim | null>(null);
  const [lineItems, setLineItems] = useState<ClaimLineItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showLineItemModal, setShowLineItemModal] = useState(false);
  const [editLineItem, setEditLineItem] = useState<ClaimLineItem | null>(null);
  const [claimForm, setClaimForm] = useState<ClaimUpdate>({});
  const [lineItemForm, setLineItemForm] = useState<ClaimLineItemCreate>({
    cpt_code: '',
    cpt_description: '',
    units: 1,
    charge_amount: 0,
  });
  const [diagnosisInput, setDiagnosisInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [claimData, lineItemsData] = await Promise.all([
        get_claim(id),
        list_claim_line_items(id),
      ]);
      setClaim(claimData);
      setLineItems(lineItemsData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const formatDate = (date: string) => {
    const d = new Date(date);
    return `${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getDate().toString().padStart(2, '0')}/${d.getFullYear()}`;
  };

  const formatDateTime = (date: string) => {
    const d = new Date(date);
    return `${formatDate(date)} ${d.toLocaleTimeString()}`;
  };

  const formatCurrency = (val: number | null) => {
    if (val === null) return '—';
    return `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const getStatusPill = (status: ClaimStatus) => {
    const colors: Record<ClaimStatus, string> = {
      draft: 'gray',
      submitted: 'blue',
      accepted: 'teal',
      rejected: 'orange',
      paid: 'green',
      denied: 'red',
      appealed: 'purple',
    };
    return <span className={`pill ${colors[status]}`}>{status}</span>;
  };

  const openEditModal = () => {
    if (!claim) return;
    setClaimForm({
      service_date: claim.service_date,
      diagnosis_codes: [...claim.diagnosis_codes],
      payer_id: claim.payer_id,
      payer_name: claim.payer_name,
      provider_npi: claim.provider_npi,
      provider_name: claim.provider_name,
      facility_npi: claim.facility_npi,
      facility_name: claim.facility_name,
      notes: claim.notes || '',
    });
    setDiagnosisInput('');
    setShowEditModal(true);
  };

  const handleAddDiagnosis = () => {
    if (diagnosisInput.trim() && (claimForm.diagnosis_codes?.length || 0) < 12) {
      setClaimForm((f) => ({
        ...f,
        diagnosis_codes: [...(f.diagnosis_codes || []), diagnosisInput.trim().toUpperCase()],
      }));
      setDiagnosisInput('');
    }
  };

  const handleRemoveDiagnosis = (idx: number) => {
    setClaimForm((f) => ({
      ...f,
      diagnosis_codes: f.diagnosis_codes?.filter((_, i) => i !== idx) || [],
    }));
  };

  const handleClaimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claim) return;
    setSaving(true);
    try {
      await update_claim(claim.id, claimForm);
      showToast('Claim updated successfully', 'success');
      setShowEditModal(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitClaim = async () => {
    if (!claim) return;
    if (!window.confirm(`Submit claim ${claim.claim_number} to clearinghouse?`)) return;
    setSubmitting(true);
    try {
      const result = await submit_claim(claim.id);
      if (result.submission_status === 'accepted') {
        showToast(`Claim submitted successfully. Tracking ID: ${result.clearinghouse_tracking_id}`, 'success');
      } else {
        showToast(`Submission rejected: ${result.errors?.join(', ') || 'Unknown error'}`, 'error');
      }
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const openLineItemModal = (item?: ClaimLineItem) => {
    if (item) {
      setEditLineItem(item);
      setLineItemForm({
        cpt_code: item.cpt_code,
        cpt_description: item.cpt_description,
        modifier_1: item.modifier_1 || undefined,
        modifier_2: item.modifier_2 || undefined,
        units: item.units,
        charge_amount: item.charge_amount,
      });
    } else {
      setEditLineItem(null);
      setLineItemForm({
        cpt_code: '',
        cpt_description: '',
        units: 1,
        charge_amount: 0,
      });
    }
    setShowLineItemModal(true);
  };

  const handleLineItemSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claim) return;
    setSaving(true);
    try {
      if (editLineItem) {
        const updateData: ClaimLineItemUpdate = {
          cpt_code: lineItemForm.cpt_code,
          cpt_description: lineItemForm.cpt_description,
          modifier_1: lineItemForm.modifier_1,
          modifier_2: lineItemForm.modifier_2,
          units: lineItemForm.units,
          charge_amount: lineItemForm.charge_amount,
        };
        await update_claim_line_item(claim.id, editLineItem.id, updateData);
        showToast('Line item updated successfully', 'success');
      } else {
        await create_claim_line_item(claim.id, lineItemForm);
        showToast('Line item added successfully', 'success');
      }
      setShowLineItemModal(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteLineItem = async (item: ClaimLineItem) => {
    if (!claim) return;
    if (!window.confirm('Delete this line item?')) return;
    try {
      await delete_claim_line_item(claim.id, item.id);
      showToast('Line item deleted successfully', 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  if (loading) {
    return <div className="loading-spinner"><div className="spinner"></div></div>;
  }

  if (error || !claim) {
    return (
      <div className="empty-state">
        <div className="empty-icon">⚠️</div>
        <div className="empty-title">Error loading claim</div>
        <div className="empty-text">{error}</div>
        <button className="btn btn-primary" onClick={() => navigate('/claims')}>Back to Claims</button>
      </div>
    );
  }

  const totalCharges = lineItems.reduce((sum, item) => sum + item.charge_amount * item.units, 0);

  return (
    <div>
      <div className="detail-header">
        <div className="detail-title-section">
          <button className="back-btn" onClick={() => navigate(-1)}>←</button>
          <div className="detail-info">
            <h1>Claim #{claim.claim_number}</h1>
            <div className="detail-meta">
              <span>{claim.patient_name}</span>
              {getStatusPill(claim.status)}
            </div>
          </div>
        </div>
        <div className="detail-actions">
          {claim.status === 'draft' && (
            <>
              <button className="btn btn-secondary" onClick={openEditModal}>✏️ Edit</button>
              <button className="btn btn-primary" onClick={handleSubmitClaim} disabled={submitting}>
                {submitting ? '⏳ Submitting...' : '📤 Submit Claim'}
              </button>
            </>
          )}
        </div>
      </div>

      <div className="detail-grid">
        <div className="detail-section">
          <h3 className="detail-section-title">Claim Information</h3>
          <div className="detail-row">
            <span className="detail-label">Claim Number</span>
            <span className="detail-value">{claim.claim_number}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Status</span>
            <span className="detail-value">{getStatusPill(claim.status)}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Service Date</span>
            <span className="detail-value">{formatDate(claim.service_date)}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Diagnosis Codes</span>
            <span className="detail-value">
              <div className="diagnosis-tags">
                {claim.diagnosis_codes.map((code, idx) => (
                  <span key={idx} className="diagnosis-tag">{code}</span>
                ))}
              </div>
            </span>
          </div>
        </div>

        <div className="detail-section">
          <h3 className="detail-section-title">Financial Summary</h3>
          <div className="detail-row">
            <span className="detail-label">Total Amount</span>
            <span className="detail-value currency">{formatCurrency(claim.total_amount)}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Allowed Amount</span>
            <span className="detail-value currency">{formatCurrency(claim.allowed_amount)}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Paid Amount</span>
            <span className="detail-value currency text-success">{formatCurrency(claim.paid_amount)}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Patient Responsibility</span>
            <span className="detail-value currency">{formatCurrency(claim.patient_responsibility)}</span>
          </div>
        </div>

        <div className="detail-section">
          <h3 className="detail-section-title">Payer Information</h3>
          <div className="detail-row">
            <span className="detail-label">Payer ID</span>
            <span className="detail-value">{claim.payer_id}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Payer Name</span>
            <span className="detail-value">{claim.payer_name}</span>
          </div>
        </div>

        <div className="detail-section">
          <h3 className="detail-section-title">Provider Information</h3>
          <div className="detail-row">
            <span className="detail-label">Provider NPI</span>
            <span className="detail-value">{claim.provider_npi}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Provider Name</span>
            <span className="detail-value">{claim.provider_name}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Facility NPI</span>
            <span className="detail-value">{claim.facility_npi || '—'}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Facility Name</span>
            <span className="detail-value">{claim.facility_name || '—'}</span>
          </div>
        </div>

        <div className="detail-section">
          <h3 className="detail-section-title">Timeline</h3>
          <div className="detail-row">
            <span className="detail-label">Created</span>
            <span className="detail-value">{formatDateTime(claim.created_at)}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Submitted</span>
            <span className="detail-value">{claim.submission_date ? formatDateTime(claim.submission_date) : '—'}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Adjudicated</span>
            <span className="detail-value">{claim.adjudication_date ? formatDateTime(claim.adjudication_date) : '—'}</span>
          </div>
        </div>

        <div className="detail-section">
          <h3 className="detail-section-title">Notes</h3>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: 14 }}>{claim.notes || 'No notes'}</p>
        </div>
      </div>

      <div className="card" style={{ marginTop: 32 }}>
        <div className="card-header">
          <h3 className="card-title">Line Items ({lineItems.length})</h3>
          {claim.status === 'draft' && (
            <button className="btn btn-primary btn-sm" onClick={() => openLineItemModal()}>+ Add Line Item</button>
          )}
        </div>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Line #</th>
                <th>CPT Code</th>
                <th>Description</th>
                <th>Modifiers</th>
                <th>Units</th>
                <th>Charge</th>
                <th>Allowed</th>
                <th>Paid</th>
                <th>Status</th>
                {claim.status === 'draft' && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {lineItems.length === 0 ? (
                <tr>
                  <td colSpan={claim.status === 'draft' ? 10 : 9} style={{ textAlign: 'center', padding: 40 }}>
                    No line items. Add one to continue.
                  </td>
                </tr>
              ) : (
                lineItems.map((item) => (
                  <tr key={item.id}>
                    <td>{item.line_number}</td>
                    <td><span className="diagnosis-tag">{item.cpt_code}</span></td>
                    <td>{item.cpt_description}</td>
                    <td>{[item.modifier_1, item.modifier_2].filter(Boolean).join(', ') || '—'}</td>
                    <td>{item.units}</td>
                    <td className="currency">{formatCurrency(item.charge_amount)}</td>
                    <td className="currency">{formatCurrency(item.allowed_amount)}</td>
                    <td className="currency">{formatCurrency(item.paid_amount)}</td>
                    <td>
                      {item.denial_code ? (
                        <span className="pill red" title={item.denial_reason || ''}>{item.denial_code}</span>
                      ) : (
                        <span className="pill green">OK</span>
                      )}
                    </td>
                    {claim.status === 'draft' && (
                      <td>
                        <div className="actions-cell">
                          <button className="action-btn" onClick={() => openLineItemModal(item)} title="Edit">✏️</button>
                          <button className="action-btn danger" onClick={() => handleDeleteLineItem(item)} title="Delete">🗑️</button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={5} style={{ textAlign: 'right', fontWeight: 600 }}>Total Charges:</td>
                <td className="currency" style={{ fontWeight: 600 }}>{formatCurrency(totalCharges)}</td>
                <td colSpan={claim.status === 'draft' ? 4 : 3}></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <div style={{ marginTop: 24, display: 'flex', gap: 12 }}>
        <button className="btn btn-secondary" onClick={() => navigate(`/patients/${claim.patient_id}`)}>
          👤 View Patient
        </button>
      </div>

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Claim</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleClaimSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Service Date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={claimForm.service_date || ''}
                      onChange={(e) => setClaimForm((f) => ({ ...f, service_date: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Payer ID</label>
                    <input
                      type="text"
                      className="form-input"
                      value={claimForm.payer_id || ''}
                      onChange={(e) => setClaimForm((f) => ({ ...f, payer_id: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Payer Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={claimForm.payer_name || ''}
                      onChange={(e) => setClaimForm((f) => ({ ...f, payer_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Provider NPI</label>
                    <input
                      type="text"
                      className="form-input"
                      maxLength={10}
                      value={claimForm.provider_npi || ''}
                      onChange={(e) => setClaimForm((f) => ({ ...f, provider_npi: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Provider Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={claimForm.provider_name || ''}
                      onChange={(e) => setClaimForm((f) => ({ ...f, provider_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Facility NPI</label>
                    <input
                      type="text"
                      className="form-input"
                      maxLength={10}
                      value={claimForm.facility_npi || ''}
                      onChange={(e) => setClaimForm((f) => ({ ...f, facility_npi: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Facility Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={claimForm.facility_name || ''}
                      onChange={(e) => setClaimForm((f) => ({ ...f, facility_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Diagnosis Codes (ICD-10)</label>
                    <div className="multi-input">
                      {claimForm.diagnosis_codes?.map((code, idx) => (
                        <span key={idx} className="multi-input-tag">
                          {code}
                          <button type="button" className="multi-input-remove" onClick={() => handleRemoveDiagnosis(idx)}>×</button>
                        </span>
                      ))}
                      <input
                        type="text"
                        placeholder="Add code & press Enter"
                        value={diagnosisInput}
                        onChange={(e) => setDiagnosisInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddDiagnosis();
                          }
                        }}
                      />
                    </div>
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Notes</label>
                    <textarea
                      className="form-input"
                      value={claimForm.notes || ''}
                      onChange={(e) => setClaimForm((f) => ({ ...f, notes: e.target.value }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : 'Update Claim'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showLineItemModal && (
        <div className="modal-overlay" onClick={() => setShowLineItemModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editLineItem ? 'Edit Line Item' : 'Add Line Item'}</h2>
              <button className="modal-close" onClick={() => setShowLineItemModal(false)}>×</button>
            </div>
            <form onSubmit={handleLineItemSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">CPT Code <span className="required">*</span></label>
                    <input
                      type="text"
                      className="form-input"
                      maxLength={10}
                      value={lineItemForm.cpt_code}
                      onChange={(e) => setLineItemForm((f) => ({ ...f, cpt_code: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Units <span className="required">*</span></label>
                    <input
                      type="number"
                      className="form-input"
                      min={1}
                      value={lineItemForm.units}
                      onChange={(e) => setLineItemForm((f) => ({ ...f, units: Number(e.target.value) }))}
                      required
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Description <span className="required">*</span></label>
                    <input
                      type="text"
                      className="form-input"
                      value={lineItemForm.cpt_description}
                      onChange={(e) => setLineItemForm((f) => ({ ...f, cpt_description: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Modifier 1</label>
                    <input
                      type="text"
                      className="form-input"
                      maxLength={2}
                      value={lineItemForm.modifier_1 || ''}
                      onChange={(e) => setLineItemForm((f) => ({ ...f, modifier_1: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Modifier 2</label>
                    <input
                      type="text"
                      className="form-input"
                      maxLength={2}
                      value={lineItemForm.modifier_2 || ''}
                      onChange={(e) => setLineItemForm((f) => ({ ...f, modifier_2: e.target.value }))}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Charge Amount <span className="required">*</span></label>
                    <input
                      type="number"
                      className="form-input"
                      min={0}
                      step={0.01}
                      value={lineItemForm.charge_amount}
                      onChange={(e) => setLineItemForm((f) => ({ ...f, charge_amount: Number(e.target.value) }))}
                      required
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowLineItemModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editLineItem ? 'Update' : 'Add'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.type}`}>
          <span className="toast-message">{toast.message}</span>
          <button className="toast-close" onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}
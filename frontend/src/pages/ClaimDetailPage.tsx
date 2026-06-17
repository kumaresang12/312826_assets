import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_claim, update_claim, advance_claim_workflow, list_approvals, list_payments, create_payment, list_claims } from '../api-client';
import type { ClaimResponse, ClaimUpdate, ClaimStatus, WorkflowStage, WorkflowAction, ApprovalResponse, PaymentResponse, PaymentCreate, PaymentMethod } from '../types';
import { PAYMENT_METHOD_OPTIONS } from '../types';

function formatDate(d: string): string {
  if (!d) return '-';
  return new Date(d).toLocaleDateString('en-US');
}

function formatCurrency(val: number | null): string {
  if (val === null) return '-';
  return '$' + val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function getStatusPill(status: ClaimStatus): string {
  const map: Record<ClaimStatus, string> = {
    submitted: 'pill-blue', under_review: 'pill-yellow', pending_approval: 'pill-orange',
    approved: 'pill-green', denied: 'pill-red', paid: 'pill-purple'
  };
  return map[status] || 'pill-gray';
}

export default function ClaimDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<ClaimResponse | null>(null);
  const [approvals, setApprovals] = useState<ApprovalResponse[]>([]);
  const [payments, setPayments] = useState<PaymentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editData, setEditData] = useState<ClaimUpdate>({});
  const [showWorkflow, setShowWorkflow] = useState<WorkflowAction | null>(null);
  const [workflowNotes, setWorkflowNotes] = useState('');
  const [showPayment, setShowPayment] = useState(false);
  const [paymentData, setPaymentData] = useState<PaymentCreate>({ claim_id: '', amount: 0, payment_method: 'ACH', payee_name: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const load = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [c, a, p] = await Promise.all([
        get_claim(id),
        list_approvals({ claim_id: id }),
        list_payments({ claim_id: id })
      ]);
      setItem(c);
      setApprovals(a.items);
      setPayments(p.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [id]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const openEdit = () => {
    if (!item) return;
    setEditData({
      diagnosis_code: item.diagnosis_code, diagnosis_description: item.diagnosis_description,
      procedure_code: item.procedure_code, procedure_description: item.procedure_description,
      billed_amount: item.billed_amount, allowed_amount: item.allowed_amount || undefined,
      paid_amount: item.paid_amount || undefined, patient_responsibility: item.patient_responsibility || undefined,
      notes: item.notes || ''
    });
    setShowEdit(true);
  };

  const handleUpdate = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_claim(id, editData);
      setItem(updated);
      setShowEdit(false);
      setToast({ msg: 'Claim updated', type: 'success' });
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleWorkflowAction = async (action: WorkflowAction) => {
    if (!id) return;
    if (action === 'approve') {
      setSaving(true);
      try {
        const updated = await advance_claim_workflow(id, { action });
        setItem(updated);
        setToast({ msg: 'Claim approved', type: 'success' });
        load();
      } catch (e) {
        setToast({ msg: (e as Error).message, type: 'error' });
      } finally {
        setSaving(false);
      }
    } else {
      setShowWorkflow(action);
      setWorkflowNotes('');
    }
  };

  const submitWorkflowAction = async () => {
    if (!id || !showWorkflow) return;
    setSaving(true);
    try {
      const updated = await advance_claim_workflow(id, { action: showWorkflow, notes: workflowNotes || undefined });
      setItem(updated);
      setShowWorkflow(null);
      setToast({ msg: `Action completed: ${showWorkflow}`, type: 'success' });
      load();
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const openPaymentModal = () => {
    if (!item) return;
    setPaymentData({ claim_id: item.id, amount: item.billed_amount, payment_method: 'ACH', payee_name: item.provider_name });
    setShowPayment(true);
  };

  const handleCreatePayment = async () => {
    setSaving(true);
    try {
      await create_payment(paymentData);
      setShowPayment(false);
      setToast({ msg: 'Payment created', type: 'success' });
      load();
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!item) return null;

  const canCreatePayment = item.status === 'approved';

  return (
    <div>
      <button className="btn btn-secondary back-btn" onClick={() => navigate(-1)}>← Back</button>
      <div className="page-header">
        <h1 className="page-title">Claim {item.claim_number}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
          {canCreatePayment && <button className="btn btn-success" onClick={openPaymentModal}>Create Payment</button>}
        </div>
      </div>

      <div className="card">
        <div className="detail-section">
          <h3 className="detail-section-title">Claim Information</h3>
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Claim Number</div><div className="detail-value">{item.claim_number}</div></div>
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${getStatusPill(item.status)}`}>{item.status.replace('_', ' ')}</span></div></div>
            <div className="detail-item"><div className="detail-label">Workflow Stage</div><div className="detail-value">{item.workflow_stage}</div></div>
            <div className="detail-item"><div className="detail-label">Claim Type</div><div className="detail-value">{item.claim_type.replace('_', ' ')}</div></div>
            <div className="detail-item"><div className="detail-label">Service Date</div><div className="detail-value">{formatDate(item.service_date)}</div></div>
            <div className="detail-item"><div className="detail-label">Submitted Date</div><div className="detail-value">{formatDate(item.submitted_date)}</div></div>
          </div>
        </div>

        <div className="detail-section">
          <h3 className="detail-section-title">Policyholder</h3>
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Name</div><div className="detail-value"><button className="link" onClick={() => navigate(`/policyholders/${item.policyholder_id}`)}>{item.policyholder_name}</button></div></div>
            <div className="detail-item"><div className="detail-label">Member ID</div><div className="detail-value">{item.member_id}</div></div>
          </div>
        </div>

        <div className="detail-section">
          <h3 className="detail-section-title">Medical Information</h3>
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Diagnosis Code</div><div className="detail-value">{item.diagnosis_code}</div></div>
            <div className="detail-item"><div className="detail-label">Diagnosis</div><div className="detail-value">{item.diagnosis_description}</div></div>
            <div className="detail-item"><div className="detail-label">Procedure Code</div><div className="detail-value">{item.procedure_code}</div></div>
            <div className="detail-item"><div className="detail-label">Procedure</div><div className="detail-value">{item.procedure_description}</div></div>
          </div>
        </div>

        <div className="detail-section">
          <h3 className="detail-section-title">Financial</h3>
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Billed Amount</div><div className="detail-value">{formatCurrency(item.billed_amount)}</div></div>
            <div className="detail-item"><div className="detail-label">Allowed Amount</div><div className="detail-value">{formatCurrency(item.allowed_amount)}</div></div>
            <div className="detail-item"><div className="detail-label">Paid Amount</div><div className="detail-value">{formatCurrency(item.paid_amount)}</div></div>
            <div className="detail-item"><div className="detail-label">Patient Responsibility</div><div className="detail-value">{formatCurrency(item.patient_responsibility)}</div></div>
          </div>
        </div>

        <div className="detail-section">
          <h3 className="detail-section-title">Provider</h3>
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Provider Name</div><div className="detail-value">{item.provider_name}</div></div>
            <div className="detail-item"><div className="detail-label">Provider NPI</div><div className="detail-value">{item.provider_npi}</div></div>
            <div className="detail-item"><div className="detail-label">Facility</div><div className="detail-value">{item.facility_name || '-'}</div></div>
          </div>
        </div>

        {item.notes && (
          <div className="detail-section">
            <h3 className="detail-section-title">Notes</h3>
            <p>{item.notes}</p>
          </div>
        )}

        {item.status !== 'paid' && item.status !== 'denied' && (
          <div className="detail-section">
            <h3 className="detail-section-title">Workflow Actions</h3>
            <div className="workflow-actions">
              <button className="btn btn-success" onClick={() => handleWorkflowAction('approve')} disabled={saving}>Approve</button>
              <button className="btn btn-danger" onClick={() => handleWorkflowAction('deny')} disabled={saving}>Deny</button>
              <button className="btn btn-warning" onClick={() => handleWorkflowAction('escalate')} disabled={saving}>Escalate</button>
              <button className="btn btn-secondary" onClick={() => handleWorkflowAction('request_info')} disabled={saving}>Request Info</button>
            </div>
          </div>
        )}
      </div>

      {approvals.length > 0 && (
        <div className="card" style={{ marginTop: '1.5rem' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '1rem' }}>Approvals</h3>
          <table>
            <thead>
              <tr><th>Level</th><th>Status</th><th>Reviewer</th><th>Due Date</th><th>Notes</th></tr>
            </thead>
            <tbody>
              {approvals.map(a => (
                <tr key={a.id}>
                  <td>{a.approval_level}</td>
                  <td><span className={`pill pill-${a.status === 'approved' ? 'green' : a.status === 'denied' ? 'red' : a.status === 'escalated' ? 'orange' : 'yellow'}`}>{a.status}</span></td>
                  <td>{a.reviewer_name || '-'}</td>
                  <td>{formatDate(a.sla_due_date)} {a.is_overdue && <span className="overdue-badge">⚠ Overdue</span>}</td>
                  <td>{a.decision_notes || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {payments.length > 0 && (
        <div className="card" style={{ marginTop: '1.5rem' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '1rem' }}>Payments</h3>
          <table>
            <thead>
              <tr><th>Reference</th><th>Amount</th><th>Method</th><th>Status</th><th>Processed</th></tr>
            </thead>
            <tbody>
              {payments.map(p => (
                <tr key={p.id}>
                  <td>{p.payment_reference}</td>
                  <td>{formatCurrency(p.amount)}</td>
                  <td>{p.payment_method}</td>
                  <td><span className={`pill pill-${p.status === 'completed' ? 'green' : p.status === 'failed' ? 'red' : p.status === 'processing' ? 'blue' : 'yellow'}`}>{p.status}</span></td>
                  <td>{p.processed_date ? formatDate(p.processed_date) : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Claim</h2>
              <button className="modal-close" onClick={() => setShowEdit(false)}>&times;</button>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Diagnosis Code</label>
                <input className="form-input" value={editData.diagnosis_code || ''} onChange={e => setEditData(f => ({ ...f, diagnosis_code: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Procedure Code</label>
                <input className="form-input" value={editData.procedure_code || ''} onChange={e => setEditData(f => ({ ...f, procedure_code: e.target.value }))} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Billed Amount</label>
                <input type="number" step="0.01" className="form-input" value={editData.billed_amount || ''} onChange={e => setEditData(f => ({ ...f, billed_amount: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Allowed Amount</label>
                <input type="number" step="0.01" className="form-input" value={editData.allowed_amount || ''} onChange={e => setEditData(f => ({ ...f, allowed_amount: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Paid Amount</label>
                <input type="number" step="0.01" className="form-input" value={editData.paid_amount || ''} onChange={e => setEditData(f => ({ ...f, paid_amount: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Patient Responsibility</label>
                <input type="number" step="0.01" className="form-input" value={editData.patient_responsibility || ''} onChange={e => setEditData(f => ({ ...f, patient_responsibility: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea className="form-textarea" value={editData.notes || ''} onChange={e => setEditData(f => ({ ...f, notes: e.target.value }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}

      {showWorkflow && (
        <div className="modal-overlay" onClick={() => setShowWorkflow(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{showWorkflow === 'deny' ? 'Deny Claim' : showWorkflow === 'escalate' ? 'Escalate Claim' : 'Request Information'}</h2>
              <button className="modal-close" onClick={() => setShowWorkflow(null)}>&times;</button>
            </div>
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea className="form-textarea" value={workflowNotes} onChange={e => setWorkflowNotes(e.target.value)} placeholder="Enter notes for this action..." />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowWorkflow(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={submitWorkflowAction} disabled={saving}>{saving ? 'Processing...' : 'Submit'}</button>
            </div>
          </div>
        </div>
      )}

      {showPayment && (
        <div className="modal-overlay" onClick={() => setShowPayment(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Payment</h2>
              <button className="modal-close" onClick={() => setShowPayment(false)}>&times;</button>
            </div>
            <div className="form-group">
              <label className="form-label required">Amount</label>
              <input type="number" step="0.01" className="form-input" value={paymentData.amount || ''} onChange={e => setPaymentData(f => ({ ...f, amount: Number(e.target.value) }))} />
            </div>
            <div className="form-group">
              <label className="form-label required">Payment Method</label>
              <select className="form-select" value={paymentData.payment_method} onChange={e => setPaymentData(f => ({ ...f, payment_method: e.target.value as PaymentMethod }))}>
                {PAYMENT_METHOD_OPTIONS.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label required">Payee Name</label>
              <input className="form-input" value={paymentData.payee_name} onChange={e => setPaymentData(f => ({ ...f, payee_name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Account Last 4</label>
              <input className="form-input" maxLength={4} value={paymentData.payee_account_last_four || ''} onChange={e => setPaymentData(f => ({ ...f, payee_account_last_four: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea className="form-textarea" value={paymentData.notes || ''} onChange={e => setPaymentData(f => ({ ...f, notes: e.target.value }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowPayment(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreatePayment} disabled={saving}>{saving ? 'Creating...' : 'Create Payment'}</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}
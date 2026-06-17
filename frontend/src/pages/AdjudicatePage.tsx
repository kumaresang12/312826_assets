import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_claim, update_claim, adjudicate_claim, list_documents, create_document, delete_document, list_payments, create_payment, update_payment } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { ClaimResponse, ClaimUpdateRequest, AdjudicationRequest, DocumentResponse, DocumentCreateRequest, PaymentResponse, PaymentCreateRequest, PaymentUpdateRequest, ClaimStatus, ClaimType, DocumentType, PaymentMethod, PaymentStatus, AdjudicationDecision } from '../types';
import { CLAIM_TYPE_OPTIONS, DOCUMENT_TYPE_OPTIONS, PAYMENT_METHOD_OPTIONS, PAYMENT_STATUS_OPTIONS, ADJUDICATION_DECISION_OPTIONS } from '../types';
function formatCurrency(val: number): string {
  return '$' + val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function formatDate(val: string): string {
  return new Date(val).toLocaleDateString('en-US');
}
function getStatusPillClass(status: ClaimStatus): string {
  const map: Record<ClaimStatus, string> = { submitted: 'pill-blue', under_review: 'pill-yellow', approved: 'pill-green', denied: 'pill-red', paid: 'pill-purple' };
  return map[status] || 'pill-gray';
}
function getTypePillClass(type: ClaimType): string {
  const map: Record<ClaimType, string> = { health: 'pill-teal', property: 'pill-orange', auto: 'pill-indigo', life: 'pill-pink' };
  return map[type] || 'pill-gray';
}
function getPaymentStatusPillClass(status: PaymentStatus): string {
  const map: Record<PaymentStatus, string> = { pending: 'pill-gray', processing: 'pill-blue', completed: 'pill-green', failed: 'pill-red' };
  return map[status] || 'pill-gray';
}
export default function ClaimDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [claim, setClaim] = useState<ClaimResponse | null>(null);
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [payments, setPayments] = useState<PaymentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAdjudicateModal, setShowAdjudicateModal] = useState(false);
  const [showDocModal, setShowDocModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showPaymentEditModal, setShowPaymentEditModal] = useState(false);
  const [editingPayment, setEditingPayment] = useState<PaymentResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [editForm, setEditForm] = useState<ClaimUpdateRequest>({});
  const [adjForm, setAdjForm] = useState<AdjudicationRequest>({ decision: 'approved', approved_amount: null, adjuster_notes: '' });
  const [docForm, setDocForm] = useState<DocumentCreateRequest>({ claim_id: '', file_name: '', document_type: 'other', file_url: '', file_size_bytes: 0 });
  const [paymentForm, setPaymentForm] = useState<PaymentCreateRequest>({ claim_id: '', amount: 0, payment_method: 'ach', payee_name: '', payee_account_last_four: '' });
  const [paymentEditForm, setPaymentEditForm] = useState<PaymentUpdateRequest>({});
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [claimData, docsData, paymentsData] = await Promise.all([
        get_claim(id),
        list_documents({ claim_id: id }),
        list_payments({ claim_id: id }),
      ]);
      setClaim(claimData);
      setDocuments(docsData.items);
      setPayments(paymentsData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleEditClick = () => {
    if (!claim) return;
    setEditForm({ policyholder_name: claim.policyholder_name, policyholder_email: claim.policyholder_email, claim_amount: claim.claim_amount, description: claim.description });
    setShowEditModal(true);
  };
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claim) return;
    setSubmitting(true);
    try {
      await update_claim(claim.id, editForm);
      setShowEditModal(false);
      setToast('Claim updated');
      loadData();
    } catch (err) { setToast((err as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleAdjudicateClick = () => {
    setAdjForm({ decision: 'approved', approved_amount: null, adjuster_notes: '' });
    setShowAdjudicateModal(true);
  };
  const handleAdjudicateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claim) return;
    setSubmitting(true);
    try {
      await adjudicate_claim(claim.id, adjForm);
      setShowAdjudicateModal(false);
      setToast('Claim adjudicated');
      loadData();
    } catch (err) { setToast((err as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleAddDocClick = () => {
    if (!id) return;
    setDocForm({ claim_id: id, file_name: '', document_type: 'other', file_url: '', file_size_bytes: 0 });
    setShowDocModal(true);
  };
  const handleDocSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await create_document(docForm);
      setShowDocModal(false);
      setToast('Document added');
      loadData();
    } catch (err) { setToast((err as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDeleteDoc = async (docId: string) => {
    if (!window.confirm('Delete this document?')) return;
    try { await delete_document(docId); setToast('Document deleted'); loadData(); }
    catch (err) { setToast((err as Error).message); }
  };
  const handleAddPaymentClick = () => {
    if (!id || !claim) return;
    setPaymentForm({ claim_id: id, amount: claim.approved_amount || 0, payment_method: 'ach', payee_name: claim.policyholder_name, payee_account_last_four: '' });
    setShowPaymentModal(true);
  };
  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await create_payment(paymentForm);
      setShowPaymentModal(false);
      setToast('Payment initiated');
      loadData();
    } catch (err) { setToast((err as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleEditPaymentClick = (payment: PaymentResponse) => {
    setEditingPayment(payment);
    setPaymentEditForm({ status: payment.status, transaction_reference: payment.transaction_reference || '' });
    setShowPaymentEditModal(true);
  };
  const handlePaymentEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPayment) return;
    setSubmitting(true);
    try {
      await update_payment(editingPayment.id, paymentEditForm);
      setShowPaymentEditModal(false);
      setToast('Payment updated');
      loadData();
    } catch (err) { setToast((err as Error).message); }
    finally { setSubmitting(false); }
  };
  const docColumns: Column<DocumentResponse>[] = [
    { key: 'file_name', header: 'File Name' },
    { key: 'document_type', header: 'Type', render: v => <span className="pill pill-gray">{String(v).replace('_', ' ')}</span> },
    { key: 'file_size_bytes', header: 'Size', render: v => `${Math.round((v as number) / 1024)} KB` },
    { key: 'created_at', header: 'Uploaded', render: v => formatDate(v as string) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <a href={row.file_url} target="_blank" rel="noopener noreferrer" className="action-btn" title="View">🔗</a>
        <button className="action-btn danger" onClick={() => handleDeleteDoc(row.id)} title="Delete">🗑️</button>
      </div>
    )},
  ];
  const paymentColumns: Column<PaymentResponse>[] = [
    { key: 'payee_name', header: 'Payee' },
    { key: 'amount', header: 'Amount', render: v => formatCurrency(v as number) },
    { key: 'payment_method', header: 'Method', render: v => <span className="pill pill-gray">{String(v).toUpperCase()}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${getPaymentStatusPillClass(v as PaymentStatus)}`}>{String(v)}</span> },
    { key: 'transaction_reference', header: 'Reference', render: v => v || '-' },
    { key: 'created_at', header: 'Created', render: v => formatDate(v as string) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="action-btn" onClick={() => handleEditPaymentClick(row)} title="Edit">✏️</button>
      </div>
    )},
  ];
  if (loading) return <div className="loading"><div className="spinner"></div>Loading claim...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!claim) return <div className="error">Claim not found</div>;
  const canAdjudicate = claim.status === 'submitted' || claim.status === 'under_review';
  const canAddPayment = claim.status === 'approved';
  return (
    <div>
      <button className="back-btn" onClick={() => navigate('/claims')}>← Back to Claims</button>
      <div className="page-header">
        <h1 className="page-title">Claim {claim.claim_number}</h1>
        <div className="actions">
          <button className="btn btn-secondary" onClick={handleEditClick}>Edit</button>
          {canAdjudicate && <button className="btn btn-primary" onClick={handleAdjudicateClick}>Adjudicate</button>}
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">Claim Details</div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Policyholder</div><div className="detail-value">{claim.policyholder_name}</div></div>
            <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{claim.policyholder_email}</div></div>
            <div className="detail-item"><div className="detail-label">Policy #</div><div className="detail-value">{claim.policy_number}</div></div>
            <div className="detail-item"><div className="detail-label">Type</div><div className="detail-value"><span className={`pill ${getTypePillClass(claim.claim_type)}`}>{claim.claim_type}</span></div></div>
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${getStatusPillClass(claim.status)}`}>{claim.status.replace('_', ' ')}</span></div></div>
            <div className="detail-item"><div className="detail-label">Claim Amount</div><div className="detail-value">{formatCurrency(claim.claim_amount)}</div></div>
            <div className="detail-item"><div className="detail-label">Approved Amount</div><div className="detail-value">{claim.approved_amount ? formatCurrency(claim.approved_amount) : '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Incident Date</div><div className="detail-value">{formatDate(claim.incident_date)}</div></div>
            <div className="detail-item"><div className="detail-label">Due Date</div><div className="detail-value"><span className={claim.is_overdue ? 'overdue' : ''}>{formatDate(claim.due_date)}{claim.is_overdue && <span className="overdue-icon"> ⚠️ OVERDUE</span>}</span></div></div>
            <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{formatDate(claim.created_at)}</div></div>
          </div>
          <div className="detail-item" style={{ marginTop: '1rem' }}><div className="detail-label">Description</div><div className="detail-value">{claim.description}</div></div>
          {claim.adjuster_notes && <div className="detail-item" style={{ marginTop: '1rem' }}><div className="detail-label">Adjuster Notes</div><div className="detail-value">{claim.adjuster_notes}</div></div>}
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">
          <span>Documents ({documents.length})</span>
          <button className="btn btn-sm btn-primary" onClick={handleAddDocClick}>+ Add Document</button>
        </div>
        <div className="card-body">
          {documents.length === 0 ? <div className="empty-state">No documents</div> : <DataTable data={documents} columns={docColumns} keyField="id" />}
        </div>
      </div>
      <div className="card">
        <div className="card-header">
          <span>Payments ({payments.length})</span>
          {canAddPayment && <button className="btn btn-sm btn-primary" onClick={handleAddPaymentClick}>+ Add Payment</button>}
        </div>
        <div className="card-body">
          {payments.length === 0 ? <div className="empty-state">No payments</div> : <DataTable data={payments} columns={paymentColumns} keyField="id" />}
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit Claim</h3><button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button></div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label required">Policyholder Name</label><input className="form-input" required value={editForm.policyholder_name || ''} onChange={e => setEditForm(f => ({ ...f, policyholder_name: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label required">Email</label><input className="form-input" type="email" required value={editForm.policyholder_email || ''} onChange={e => setEditForm(f => ({ ...f, policyholder_email: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label required">Claim Amount</label><input className="form-input" type="number" step="0.01" min="0.01" required value={editForm.claim_amount || ''} onChange={e => setEditForm(f => ({ ...f, claim_amount: Number(e.target.value) }))} /></div>
                <div className="form-group"><label className="form-label required">Description</label><textarea className="form-textarea" required value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} /></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
            </form>
          </div>
        </div>
      )}
      {showAdjudicateModal && (
        <div className="modal-overlay" onClick={() => setShowAdjudicateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Adjudicate Claim</h3><button className="modal-close" onClick={() => setShowAdjudicateModal(false)}>&times;</button></div>
            <form onSubmit={handleAdjudicateSubmit}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label required">Decision</label><select className="form-select" required value={adjForm.decision} onChange={e => setAdjForm(f => ({ ...f, decision: e.target.value as AdjudicationDecision }))}>{ADJUDICATION_DECISION_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}</select></div>
                {adjForm.decision === 'approved' && <div className="form-group"><label className="form-label">Approved Amount</label><input className="form-input" type="number" step="0.01" min="0" value={adjForm.approved_amount ?? ''} onChange={e => setAdjForm(f => ({ ...f, approved_amount: e.target.value ? Number(e.target.value) : null }))} /></div>}
                <div className="form-group"><label className="form-label required">Adjuster Notes</label><textarea className="form-textarea" required value={adjForm.adjuster_notes} onChange={e => setAdjForm(f => ({ ...f, adjuster_notes: e.target.value }))} /></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowAdjudicateModal(false)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Submitting...' : 'Submit'}</button></div>
            </form>
          </div>
        </div>
      )}
      {showDocModal && (
        <div className="modal-overlay" onClick={() => setShowDocModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Add Document</h3><button className="modal-close" onClick={() => setShowDocModal(false)}>&times;</button></div>
            <form onSubmit={handleDocSubmit}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label required">File Name</label><input className="form-input" required value={docForm.file_name} onChange={e => setDocForm(f => ({ ...f, file_name: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label required">Document Type</label><select className="form-select" required value={docForm.document_type} onChange={e => setDocForm(f => ({ ...f, document_type: e.target.value as DocumentType }))}>{DOCUMENT_TYPE_OPTIONS.map(d => <option key={d} value={d}>{d.replace('_', ' ')}</option>)}</select></div>
                <div className="form-group"><label className="form-label required">File URL</label><input className="form-input" type="url" required value={docForm.file_url} onChange={e => setDocForm(f => ({ ...f, file_url: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">File Size (bytes)</label><input className="form-input" type="number" min="0" value={docForm.file_size_bytes || ''} onChange={e => setDocForm(f => ({ ...f, file_size_bytes: Number(e.target.value) || 0 }))} /></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowDocModal(false)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Adding...' : 'Add'}</button></div>
            </form>
          </div>
        </div>
      )}
      {showPaymentModal && (
        <div className="modal-overlay" onClick={() => setShowPaymentModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Add Payment</h3><button className="modal-close" onClick={() => setShowPaymentModal(false)}>&times;</button></div>
            <form onSubmit={handlePaymentSubmit}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label required">Amount</label><input className="form-input" type="number" step="0.01" min="0.01" required value={paymentForm.amount || ''} onChange={e => setPaymentForm(f => ({ ...f, amount: Number(e.target.value) }))} /></div>
                <div className="form-group"><label className="form-label required">Payment Method</label><select className="form-select" required value={paymentForm.payment_method} onChange={e => setPaymentForm(f => ({ ...f, payment_method: e.target.value as PaymentMethod }))}>{PAYMENT_METHOD_OPTIONS.map(m => <option key={m} value={m}>{m.toUpperCase()}</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Payee Name</label><input className="form-input" required value={paymentForm.payee_name} onChange={e => setPaymentForm(f => ({ ...f, payee_name: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Account Last 4</label><input className="form-input" maxLength={4} value={paymentForm.payee_account_last_four || ''} onChange={e => setPaymentForm(f => ({ ...f, payee_account_last_four: e.target.value }))} /></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowPaymentModal(false)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button></div>
            </form>
          </div>
        </div>
      )}
      {showPaymentEditModal && editingPayment && (
        <div className="modal-overlay" onClick={() => setShowPaymentEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit Payment</h3><button className="modal-close" onClick={() => setShowPaymentEditModal(false)}>&times;</button></div>
            <form onSubmit={handlePaymentEditSubmit}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label required">Status</label><select className="form-select" required value={paymentEditForm.status || ''} onChange={e => setPaymentEditForm(f => ({ ...f, status: e.target.value as PaymentStatus }))}>{PAYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Transaction Reference</label><input className="form-input" value={paymentEditForm.transaction_reference || ''} onChange={e => setPaymentEditForm(f => ({ ...f, transaction_reference: e.target.value }))} /></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowPaymentEditModal(false)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
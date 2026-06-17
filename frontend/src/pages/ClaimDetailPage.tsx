import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_claim, update_claim, update_claim_status, get_documents, create_document, delete_document, verify_document, get_payments, create_payment } from '../api-client';
import type { Claim, ClaimUpdate, ClaimStatusUpdate, Document, DocumentCreate, DocumentVerification, Payment, PaymentCreate, ClaimStatus, ClaimType, DocumentType, VerificationStatus, PaymentMethod, PaymentStatus } from '../types';
import { CLAIM_STATUS_OPTIONS, CLAIM_TYPE_OPTIONS, DOCUMENT_TYPE_OPTIONS, VERIFICATION_STATUS_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ClaimDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [claim, setClaim] = useState<Claim | null>(null);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [showStatus, setShowStatus] = useState(false);
  const [showDocCreate, setShowDocCreate] = useState(false);
  const [showVerify, setShowVerify] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<Document | null>(null);
  const [claimForm, setClaimForm] = useState<ClaimUpdate>({});
  const [statusForm, setStatusForm] = useState<ClaimStatusUpdate>({ status: 'submitted' });
  const [docForm, setDocForm] = useState<DocumentCreate>({ claim_id: '', file_name: '', file_url: '', document_type: 'receipt' });
  const [verifyForm, setVerifyForm] = useState<DocumentVerification>({ verification_status: 'pending' });
  const [paymentForm, setPaymentForm] = useState<PaymentCreate>({ claim_id: '', amount: 0, payment_method: 'bank_transfer' });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (!id) return;
    loadAll();
  }, [id]);
  const loadAll = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [c, d, p] = await Promise.all([get_claim(id), get_documents({ claim_id: id }), get_payments({ claim_id: id })]);
      setClaim(c);
      setDocuments(d.items);
      setPayments(p.items);
      setClaimForm({ claim_type: c.claim_type, description: c.description, incident_date: c.incident_date, amount: c.amount, approved_amount: c.approved_amount, reviewer_notes: c.reviewer_notes });
      setStatusForm({ status: c.status, approved_amount: c.approved_amount, reviewer_notes: c.reviewer_notes });
      setDocForm(f => ({ ...f, claim_id: id }));
      setPaymentForm({ claim_id: id, amount: c.approved_amount ?? c.amount, payment_method: 'bank_transfer' });
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  const handleClaimUpdate = async () => {
    if (!id) return;
    setSaving(true);
    try { const updated = await update_claim(id, claimForm); setClaim(updated); setShowEdit(false); setToast('Claim updated'); } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleStatusUpdate = async () => {
    if (!id) return;
    setSaving(true);
    try { const updated = await update_claim_status(id, statusForm); setClaim(updated); setShowStatus(false); setToast('Status updated'); } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDocCreate = async () => {
    setSaving(true);
    try { await create_document(docForm); const d = await get_documents({ claim_id: id }); setDocuments(d.items); setShowDocCreate(false); setDocForm({ claim_id: id || '', file_name: '', file_url: '', document_type: 'receipt' }); setToast('Document added'); } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleVerify = async () => {
    if (!selectedDoc) return;
    setSaving(true);
    try { await verify_document(selectedDoc.id, verifyForm); const d = await get_documents({ claim_id: id }); setDocuments(d.items); setShowVerify(false); setSelectedDoc(null); setToast('Document verified'); } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDocDelete = async (doc: Document) => {
    if (!window.confirm(`Delete ${doc.file_name}?`)) return;
    try { await delete_document(doc.id); const d = await get_documents({ claim_id: id }); setDocuments(d.items); setToast('Document deleted'); } catch (e) { setToast((e as Error).message); }
  };
  const handlePaymentCreate = async () => {
    setSaving(true);
    try { await create_payment(paymentForm); const p = await get_payments({ claim_id: id }); setPayments(p.items); setShowPayment(false); setToast('Payment created'); } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const openVerify = (doc: Document) => { setSelectedDoc(doc); setVerifyForm({ verification_status: doc.verification_status, verification_notes: doc.verification_notes }); setShowVerify(true); };
  const getClaimStatusPill = (status: ClaimStatus) => {
    const cls = status === 'submitted' ? 'pill-blue' : status === 'under_review' ? 'pill-orange' : status === 'approved' ? 'pill-green' : status === 'rejected' ? 'pill-red' : 'pill-purple';
    return <span className={`pill ${cls}`}>{status.replace('_', ' ')}</span>;
  };
  const getVerifyPill = (status: VerificationStatus) => {
    const cls = status === 'pending' ? 'pill-yellow' : status === 'verified' ? 'pill-green' : 'pill-red';
    return <span className={`pill ${cls}`}>{status}</span>;
  };
  const getPaymentStatusPill = (status: PaymentStatus) => {
    const cls = status === 'pending' ? 'pill-yellow' : status === 'processing' ? 'pill-blue' : status === 'completed' ? 'pill-green' : 'pill-red';
    return <span className={`pill ${cls}`}>{status}</span>;
  };
  const formatSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };
  const docColumns: Column<Document>[] = [
    { key: 'file_name', header: 'File Name' },
    { key: 'document_type', header: 'Type' },
    { key: 'verification_status', header: 'Status', render: (v) => getVerifyPill(v as VerificationStatus) },
    { key: 'file_size', header: 'Size', render: (v) => formatSize(v as number) },
    { key: 'created_at', header: 'Uploaded', render: (v) => new Date(v as string).toLocaleDateString() },
  ];
  const paymentColumns: Column<Payment>[] = [
    { key: 'payment_reference', header: 'Reference' },
    { key: 'amount', header: 'Amount', render: (v) => `$${(v as number).toFixed(2)}` },
    { key: 'payment_method', header: 'Method', render: (v) => (v as string).replace('_', ' ') },
    { key: 'status', header: 'Status', render: (v) => getPaymentStatusPill(v as PaymentStatus) },
    { key: 'processed_at', header: 'Processed', render: (v) => v ? new Date(v as string).toLocaleDateString() : '-' },
  ];
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error-msg">{error}</div>;
  if (!claim) return <div className="error-msg">Claim not found</div>;
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">Claim {claim.claim_number}</h1>
          {getClaimStatusPill(claim.status)}
        </div>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => setShowEdit(true)}>Edit Claim</button>
          <button className="btn btn-primary" onClick={() => setShowStatus(true)}>Update Status</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Policyholder</div><div className="detail-value"><span className="link" onClick={() => navigate(`/policyholders/${claim.policyholder_id}`)}>{claim.policyholder_name}</span></div></div>
          <div className="detail-item"><div className="detail-label">Claim Type</div><div className="detail-value">{claim.claim_type}</div></div>
          <div className="detail-item"><div className="detail-label">Incident Date</div><div className="detail-value">{new Date(claim.incident_date).toLocaleDateString()}</div></div>
          <div className="detail-item"><div className="detail-label">Submitted</div><div className="detail-value">{new Date(claim.submitted_at).toLocaleDateString()}</div></div>
          <div className="detail-item"><div className="detail-label">Claimed Amount</div><div className="detail-value">${claim.amount.toFixed(2)}</div></div>
          <div className="detail-item"><div className="detail-label">Approved Amount</div><div className="detail-value">{claim.approved_amount !== null ? `$${claim.approved_amount.toFixed(2)}` : '-'}</div></div>
        </div>
        <div className="detail-item" style={{ marginTop: '1rem' }}><div className="detail-label">Description</div><div className="detail-value">{claim.description}</div></div>
        {claim.reviewer_notes && <div className="detail-item" style={{ marginTop: '1rem' }}><div className="detail-label">Reviewer Notes</div><div className="detail-value">{claim.reviewer_notes}</div></div>}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.5rem' }}>
        <h2 className="section-title" style={{ margin: 0 }}>Documents ({documents.length})</h2>
        <button className="btn btn-primary" onClick={() => setShowDocCreate(true)}>+ Add Document</button>
      </div>
      <div className="card" style={{ marginTop: '0.5rem' }}>
        {documents.length === 0 ? <div className="empty-state"><p>No documents uploaded.</p></div> : (
          <DataTable<Document> data={documents} columns={docColumns} actions={(row) => (
            <div className="actions">
              <button className="btn btn-icon" onClick={() => openVerify(row)} title="Verify">✓</button>
              <button className="btn btn-icon" onClick={() => handleDocDelete(row)} title="Delete">🗑️</button>
            </div>
          )} />
        )}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.5rem' }}>
        <h2 className="section-title" style={{ margin: 0 }}>Payments ({payments.length})</h2>
        {claim.status === 'approved' && <button className="btn btn-primary" onClick={() => setShowPayment(true)}>+ Process Payment</button>}
      </div>
      <div className="card" style={{ marginTop: '0.5rem' }}>
        {payments.length === 0 ? <div className="empty-state"><p>No payments processed.</p></div> : (
          <DataTable<Payment> data={payments} columns={paymentColumns} />
        )}
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Claim</h2><button className="btn btn-icon" onClick={() => setShowEdit(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Claim Type</label><select className="form-select" value={claimForm.claim_type} onChange={e => setClaimForm(f => ({ ...f, claim_type: e.target.value as ClaimType }))}>{CLAIM_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={claimForm.description || ''} onChange={e => setClaimForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Incident Date</label><input className="form-input" type="date" value={claimForm.incident_date || ''} onChange={e => setClaimForm(f => ({ ...f, incident_date: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Amount</label><input className="form-input" type="number" step="0.01" min="0" value={claimForm.amount ?? ''} onChange={e => setClaimForm(f => ({ ...f, amount: Number(e.target.value) }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button><button className="btn btn-primary" onClick={handleClaimUpdate} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {showStatus && (
        <div className="modal-overlay" onClick={() => setShowStatus(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Update Status</h2><button className="btn btn-icon" onClick={() => setShowStatus(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Status</label><select className="form-select" value={statusForm.status} onChange={e => setStatusForm(f => ({ ...f, status: e.target.value as ClaimStatus }))}>{CLAIM_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              {statusForm.status === 'approved' && <div className="form-group"><label className="form-label">Approved Amount</label><input className="form-input" type="number" step="0.01" min="0" value={statusForm.approved_amount ?? ''} onChange={e => setStatusForm(f => ({ ...f, approved_amount: e.target.value ? Number(e.target.value) : null }))} /></div>}
              <div className="form-group"><label className="form-label">Reviewer Notes</label><textarea className="form-textarea" value={statusForm.reviewer_notes ?? ''} onChange={e => setStatusForm(f => ({ ...f, reviewer_notes: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowStatus(false)}>Cancel</button><button className="btn btn-primary" onClick={handleStatusUpdate} disabled={saving}>{saving ? 'Saving...' : 'Update'}</button></div>
          </div>
        </div>
      )}
      {showDocCreate && (
        <div className="modal-overlay" onClick={() => setShowDocCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Add Document</h2><button className="btn btn-icon" onClick={() => setShowDocCreate(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">File Name</label><input className="form-input" value={docForm.file_name} onChange={e => setDocForm(f => ({ ...f, file_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">File URL</label><input className="form-input" value={docForm.file_url} onChange={e => setDocForm(f => ({ ...f, file_url: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">File Size (bytes)</label><input className="form-input" type="number" min="0" value={docForm.file_size ?? ''} onChange={e => setDocForm(f => ({ ...f, file_size: e.target.value ? Number(e.target.value) : undefined }))} /></div>
              <div className="form-group"><label className="form-label required">Document Type</label><select className="form-select" value={docForm.document_type} onChange={e => setDocForm(f => ({ ...f, document_type: e.target.value as DocumentType }))}>{DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowDocCreate(false)}>Cancel</button><button className="btn btn-primary" onClick={handleDocCreate} disabled={saving}>{saving ? 'Saving...' : 'Add'}</button></div>
          </div>
        </div>
      )}
      {showVerify && (
        <div className="modal-overlay" onClick={() => setShowVerify(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Verify Document</h2><button className="btn btn-icon" onClick={() => setShowVerify(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Verification Status</label><select className="form-select" value={verifyForm.verification_status} onChange={e => setVerifyForm(f => ({ ...f, verification_status: e.target.value as VerificationStatus }))}>{VERIFICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={verifyForm.verification_notes ?? ''} onChange={e => setVerifyForm(f => ({ ...f, verification_notes: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowVerify(false)}>Cancel</button><button className="btn btn-primary" onClick={handleVerify} disabled={saving}>{saving ? 'Saving...' : 'Verify'}</button></div>
          </div>
        </div>
      )}
      {showPayment && (
        <div className="modal-overlay" onClick={() => setShowPayment(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Process Payment</h2><button className="btn btn-icon" onClick={() => setShowPayment(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Amount</label><input className="form-input" type="number" step="0.01" min="0" value={paymentForm.amount} onChange={e => setPaymentForm(f => ({ ...f, amount: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label required">Payment Method</label><select className="form-select" value={paymentForm.payment_method} onChange={e => setPaymentForm(f => ({ ...f, payment_method: e.target.value as PaymentMethod }))}>{PAYMENT_METHOD_OPTIONS.map(m => <option key={m} value={m}>{m.replace('_', ' ')}</option>)}</select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowPayment(false)}>Cancel</button><button className="btn btn-primary" onClick={handlePaymentCreate} disabled={saving}>{saving ? 'Saving...' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
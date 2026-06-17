import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_claim, update_claim, list_assessments, list_settlements, list_documents, create_assessment, create_settlement, create_document, delete_document, list_claims } from '../api-client';
import type { ClaimResponse, ClaimUpdate, AssessmentResponse, SettlementResponse, DocumentResponse, AssessmentCreate, SettlementCreate, DocumentCreate, ClaimResponse as ClaimListItem } from '../types';
import { LOSS_TYPE_OPTIONS, DOCUMENT_TYPE_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types';
const statusColors: Record<string, string> = {
  draft: 'pill-gray', submitted: 'pill-blue', assigned: 'pill-indigo', in_review: 'pill-yellow',
  approved: 'pill-green', denied: 'pill-red', settled: 'pill-teal', closed: 'pill-gray',
  pending: 'pill-gray', in_progress: 'pill-blue', pending_approval: 'pill-yellow', paid: 'pill-teal'
};
export default function ClaimDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [claim, setClaim] = useState<ClaimResponse | null>(null);
  const [assessments, setAssessments] = useState<AssessmentResponse[]>([]);
  const [settlements, setSettlements] = useState<SettlementResponse[]>([]);
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [claims, setClaims] = useState<ClaimListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [showAssessment, setShowAssessment] = useState(false);
  const [showSettlement, setShowSettlement] = useState(false);
  const [showDocument, setShowDocument] = useState(false);
  const [editForm, setEditForm] = useState<ClaimUpdate>({});
  const [assessmentForm, setAssessmentForm] = useState<AssessmentCreate>({ claim_id: '', damage_description: '', reserve_amount: 0 });
  const [settlementForm, setSettlementForm] = useState<SettlementCreate>({ claim_id: '', settlement_amount: 0, payment_method: 'ach' });
  const [documentForm, setDocumentForm] = useState<DocumentCreate>({ claim_id: '', file_name: '', document_type: 'other', file_url: '' });
  const [submitting, setSubmitting] = useState(false);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [claimRes, assessRes, settleRes, docsRes, claimsRes] = await Promise.all([
        get_claim(id),
        list_assessments({ claim_id: id }),
        list_settlements({ claim_id: id }),
        list_documents({ claim_id: id }),
        list_claims({ page_size: 100 })
      ]);
      setClaim(claimRes);
      setAssessments(assessRes.items);
      setSettlements(settleRes.items);
      setDocuments(docsRes.items);
      setClaims(claimsRes.items);
      setAssessmentForm(f => ({ ...f, claim_id: id }));
      setSettlementForm(f => ({ ...f, claim_id: id }));
      setDocumentForm(f => ({ ...f, claim_id: id }));
      setError(null);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const formatCurrency = (v: number | null) => v != null ? `$${v.toLocaleString('en-US', { minimumFractionDigits: 2 })}` : '-';
  const handleEdit = async () => {
    if (!claim) return;
    setSubmitting(true);
    try {
      const updated = await update_claim(claim.id, editForm);
      setClaim(updated);
      setShowEdit(false);
      setToast('Claim updated');
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleCreateAssessment = async () => {
    setSubmitting(true);
    try {
      await create_assessment(assessmentForm);
      setShowAssessment(false);
      setAssessmentForm({ claim_id: id || '', damage_description: '', reserve_amount: 0 });
      setToast('Assessment created');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleCreateSettlement = async () => {
    setSubmitting(true);
    try {
      await create_settlement(settlementForm);
      setShowSettlement(false);
      setSettlementForm({ claim_id: id || '', settlement_amount: 0, payment_method: 'ach' });
      setToast('Settlement created');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleCreateDocument = async () => {
    setSubmitting(true);
    try {
      await create_document(documentForm);
      setShowDocument(false);
      setDocumentForm({ claim_id: id || '', file_name: '', document_type: 'other', file_url: '' });
      setToast('Document uploaded');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDeleteDocument = async (docId: string) => {
    if (!window.confirm('Delete this document?')) return;
    try {
      await delete_document(docId);
      setToast('Document deleted');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const assessmentCols: Column<AssessmentResponse>[] = [
    { key: 'damage_description', header: 'Description', render: v => (v as string).substring(0, 50) + '...' },
    { key: 'reserve_amount', header: 'Reserve', render: v => formatCurrency(v as number) },
    { key: 'recommended_amount', header: 'Recommended', render: v => formatCurrency(v as number | null) },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${statusColors[v as string]}`}>{(v as string).replace('_', ' ')}</span> }
  ];
  const settlementCols: Column<SettlementResponse>[] = [
    { key: 'settlement_amount', header: 'Amount', render: v => formatCurrency(v as number) },
    { key: 'payment_method', header: 'Method', render: v => (v as string).toUpperCase() },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${statusColors[v as string]}`}>{(v as string).replace('_', ' ')}</span> },
    { key: 'paid_at', header: 'Paid At', render: v => v ? formatDate(v as string) : '-' }
  ];
  const documentCols: Column<DocumentResponse>[] = [
    { key: 'file_name', header: 'File Name' },
    { key: 'document_type', header: 'Type', render: v => (v as string).replace('_', ' ') },
    { key: 'created_at', header: 'Uploaded', render: v => formatDate(v as string) }
  ];
  if (loading) return <div className="loading">Loading claim...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!claim) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Claim: {claim.claim_number}</h1>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={() => { setShowEdit(true); setEditForm({ loss_description: claim.loss_description, loss_location: claim.loss_location || '', estimated_amount: claim.estimated_amount || undefined }); }}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Claim Number</div><div className="detail-value">{claim.claim_number}</div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${statusColors[claim.status]}`}>{claim.status.replace('_', ' ')}</span></div></div>
          <div className="detail-item"><div className="detail-label">Policyholder</div><div className="detail-value">{claim.policyholder_name}</div></div>
          <div className="detail-item"><div className="detail-label">Policy Number</div><div className="detail-value">{claim.policy_number}</div></div>
          <div className="detail-item"><div className="detail-label">Loss Type</div><div className="detail-value">{claim.loss_type}</div></div>
          <div className="detail-item"><div className="detail-label">Loss Date</div><div className="detail-value">{formatDate(claim.loss_date)}</div></div>
          <div className="detail-item"><div className="detail-label">Estimated Amount</div><div className="detail-value">{formatCurrency(claim.estimated_amount)}</div></div>
          <div className="detail-item"><div className="detail-label">Assigned To</div><div className="detail-value">{claim.assigned_to_name || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Loss Location</div><div className="detail-value">{claim.loss_location || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{formatDate(claim.created_at)}</div></div>
        </div>
        <div className="detail-item" style={{ gridColumn: 'span 2' }}><div className="detail-label">Description</div><div className="detail-value">{claim.loss_description}</div></div>
      </div>
      <div className="card">
        <div className="page-header" style={{ marginBottom: '1rem' }}>
          <h3 className="section-title" style={{ margin: 0, border: 0, padding: 0 }}>Assessments</h3>
          <button className="btn btn-sm btn-primary" onClick={() => setShowAssessment(true)}>+ Add Assessment</button>
        </div>
        <DataTable data={assessments} columns={assessmentCols} />
      </div>
      <div className="card">
        <div className="page-header" style={{ marginBottom: '1rem' }}>
          <h3 className="section-title" style={{ margin: 0, border: 0, padding: 0 }}>Settlements</h3>
          <button className="btn btn-sm btn-primary" onClick={() => setShowSettlement(true)}>+ Add Settlement</button>
        </div>
        <DataTable data={settlements} columns={settlementCols} />
      </div>
      <div className="card">
        <div className="page-header" style={{ marginBottom: '1rem' }}>
          <h3 className="section-title" style={{ margin: 0, border: 0, padding: 0 }}>Documents</h3>
          <button className="btn btn-sm btn-primary" onClick={() => setShowDocument(true)}>+ Add Document</button>
        </div>
        <DataTable data={documents} columns={documentCols} actions={row => (
          <button className="icon-btn danger" onClick={() => handleDeleteDocument(row.id)}>🗑️</button>
        )} />
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Claim</h2><button className="modal-close" onClick={() => setShowEdit(false)}>×</button></div>
            <div className="form-group"><label className="form-label">Description</label>
              <textarea className="form-textarea" value={editForm.loss_description || ''} onChange={e => setEditForm(f => ({ ...f, loss_description: e.target.value }))} />
            </div>
            <div className="form-group"><label className="form-label">Loss Location</label>
              <input className="form-input" value={editForm.loss_location || ''} onChange={e => setEditForm(f => ({ ...f, loss_location: e.target.value }))} />
            </div>
            <div className="form-group"><label className="form-label">Estimated Amount</label>
              <input type="number" step="0.01" className="form-input" value={editForm.estimated_amount || ''} onChange={e => setEditForm(f => ({ ...f, estimated_amount: e.target.value ? Number(e.target.value) : undefined }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting} onClick={handleEdit}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showAssessment && (
        <div className="modal-overlay" onClick={() => setShowAssessment(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">New Assessment</h2><button className="modal-close" onClick={() => setShowAssessment(false)}>×</button></div>
            <div className="form-group"><label className="form-label required">Claim</label>
              <select className="form-select" value={assessmentForm.claim_id} onChange={e => setAssessmentForm(f => ({ ...f, claim_id: e.target.value }))}>
                {claims.map(c => <option key={c.id} value={c.id}>{c.claim_number}</option>)}
              </select>
            </div>
            <div className="form-group"><label className="form-label required">Damage Description</label>
              <textarea className="form-textarea" value={assessmentForm.damage_description} onChange={e => setAssessmentForm(f => ({ ...f, damage_description: e.target.value }))} />
            </div>
            <div className="form-group"><label className="form-label required">Reserve Amount</label>
              <input type="number" step="0.01" className="form-input" value={assessmentForm.reserve_amount} onChange={e => setAssessmentForm(f => ({ ...f, reserve_amount: Number(e.target.value) }))} />
            </div>
            <div className="form-group"><label className="form-label">Recommended Amount</label>
              <input type="number" step="0.01" className="form-input" value={assessmentForm.recommended_amount || ''} onChange={e => setAssessmentForm(f => ({ ...f, recommended_amount: e.target.value ? Number(e.target.value) : undefined }))} />
            </div>
            <div className="form-group"><label className="form-label">Notes</label>
              <textarea className="form-textarea" value={assessmentForm.assessment_notes || ''} onChange={e => setAssessmentForm(f => ({ ...f, assessment_notes: e.target.value }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowAssessment(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting || !assessmentForm.damage_description} onClick={handleCreateAssessment}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showSettlement && (
        <div className="modal-overlay" onClick={() => setShowSettlement(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">New Settlement</h2><button className="modal-close" onClick={() => setShowSettlement(false)}>×</button></div>
            <div className="form-group"><label className="form-label required">Claim</label>
              <select className="form-select" value={settlementForm.claim_id} onChange={e => setSettlementForm(f => ({ ...f, claim_id: e.target.value }))}>
                {claims.map(c => <option key={c.id} value={c.id}>{c.claim_number}</option>)}
              </select>
            </div>
            <div className="form-group"><label className="form-label required">Settlement Amount</label>
              <input type="number" step="0.01" className="form-input" value={settlementForm.settlement_amount} onChange={e => setSettlementForm(f => ({ ...f, settlement_amount: Number(e.target.value) }))} />
            </div>
            <div className="form-group"><label className="form-label required">Payment Method</label>
              <select className="form-select" value={settlementForm.payment_method} onChange={e => setSettlementForm(f => ({ ...f, payment_method: e.target.value as typeof settlementForm.payment_method }))}>
                {PAYMENT_METHOD_OPTIONS.map(m => <option key={m} value={m}>{m.toUpperCase()}</option>)}
              </select>
            </div>
            <div className="form-group"><label className="form-label">Payee Name</label>
              <input className="form-input" value={settlementForm.payee_name || ''} onChange={e => setSettlementForm(f => ({ ...f, payee_name: e.target.value }))} />
            </div>
            <div className="form-group"><label className="form-label">Notes</label>
              <textarea className="form-textarea" value={settlementForm.settlement_notes || ''} onChange={e => setSettlementForm(f => ({ ...f, settlement_notes: e.target.value }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowSettlement(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting} onClick={handleCreateSettlement}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showDocument && (
        <div className="modal-overlay" onClick={() => setShowDocument(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Upload Document</h2><button className="modal-close" onClick={() => setShowDocument(false)}>×</button></div>
            <div className="form-group"><label className="form-label required">Claim</label>
              <select className="form-select" value={documentForm.claim_id} onChange={e => setDocumentForm(f => ({ ...f, claim_id: e.target.value }))}>
                {claims.map(c => <option key={c.id} value={c.id}>{c.claim_number}</option>)}
              </select>
            </div>
            <div className="form-group"><label className="form-label required">File Name</label>
              <input className="form-input" value={documentForm.file_name} onChange={e => setDocumentForm(f => ({ ...f, file_name: e.target.value }))} />
            </div>
            <div className="form-group"><label className="form-label required">Document Type</label>
              <select className="form-select" value={documentForm.document_type} onChange={e => setDocumentForm(f => ({ ...f, document_type: e.target.value as typeof documentForm.document_type }))}>
                {DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="form-group"><label className="form-label required">File URL</label>
              <input className="form-input" value={documentForm.file_url} onChange={e => setDocumentForm(f => ({ ...f, file_url: e.target.value }))} />
            </div>
            <div className="form-group"><label className="form-label">Description</label>
              <textarea className="form-textarea" value={documentForm.description || ''} onChange={e => setDocumentForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowDocument(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting || !documentForm.file_name || !documentForm.file_url} onClick={handleCreateDocument}>{submitting ? 'Uploading...' : 'Upload'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_claim, update_claim, update_claim_status, assign_claim, list_documents, create_document, delete_document, list_assessments, create_assessment, list_settlements, create_settlement, list_users } from '../api-client';
import type { ClaimResponse, ClaimUpdate, DocumentResponse, DocumentCreate, AssessmentResponse, AssessmentCreate, SettlementResponse, SettlementCreate, UserResponse, ClaimStatus, DocumentType, ClaimType } from '../types';
import { CLAIM_STATUS_OPTIONS, DOCUMENT_TYPE_OPTIONS, CLAIM_TYPE_OPTIONS } from '../types';

export default function ClaimDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [claim, setClaim] = useState<ClaimResponse | null>(null);
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [assessments, setAssessments] = useState<AssessmentResponse[]>([]);
  const [settlements, setSettlements] = useState<SettlementResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDocModal, setShowDocModal] = useState(false);
  const [showAssessModal, setShowAssessModal] = useState(false);
  const [showSettleModal, setShowSettleModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [editForm, setEditForm] = useState<ClaimUpdate>({});
  const [docForm, setDocForm] = useState<DocumentCreate>({ claim_id: '', file_name: '', document_type: 'photo', file_url: '' });
  const [assessForm, setAssessForm] = useState<AssessmentCreate>({ claim_id: '', damage_description: '', estimated_repair_cost: 0, reserve_amount: 0 });
  const [settleForm, setSettleForm] = useState<SettlementCreate>({ claim_id: '', settlement_amount: 0, payee_name: '' });
  const [assignUserId, setAssignUserId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [c, docs, assess, settle, usrs] = await Promise.all([
        get_claim(id),
        list_documents({ claim_id: id }),
        list_assessments({ claim_id: id }),
        list_settlements({ claim_id: id }),
        list_users({ role: 'claims_processor', page_size: 100 })
      ]);
      setClaim(c);
      setDocuments(docs.items);
      setAssessments(assess.items);
      setSettlements(settle.items);
      setUsers(usrs.items);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const formatCurrency = (amt: number) => `$${amt.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US');
  const formatDateTime = (d: string) => new Date(d).toLocaleString('en-US', { dateStyle: 'short', timeStyle: 'short' });

  const handleStatusChange = async (status: ClaimStatus) => {
    if (!claim) return;
    try {
      const updated = await update_claim_status(claim.id, status);
      setClaim(updated);
      setToast('Status updated');
    } catch (e) { setToast((e as Error).message); }
  };

  const openEdit = () => {
    if (!claim) return;
    setEditForm({ loss_description: claim.loss_description, loss_amount: claim.loss_amount, loss_location: claim.loss_location || '', notes: claim.notes || '' });
    setShowEditModal(true);
  };

  const handleEditSubmit = async () => {
    if (!claim) return;
    setSubmitting(true);
    try {
      const updated = await update_claim(claim.id, editForm);
      setClaim(updated);
      setShowEditModal(false);
      setToast('Claim updated');
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };

  const openAssign = () => {
    setAssignUserId(users[0]?.id || '');
    setShowAssignModal(true);
  };

  const handleAssign = async () => {
    if (!claim) return;
    setSubmitting(true);
    try {
      const updated = await assign_claim(claim.id, assignUserId);
      setClaim(updated);
      setShowAssignModal(false);
      setToast('Claim assigned');
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };

  const openDocModal = () => {
    setDocForm({ claim_id: id!, file_name: '', document_type: 'photo', file_url: '' });
    setShowDocModal(true);
  };

  const handleDocSubmit = async () => {
    setSubmitting(true);
    try {
      const created = await create_document(docForm);
      setDocuments(prev => [created, ...prev]);
      setShowDocModal(false);
      setToast('Document added');
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };

  const handleDeleteDoc = async (doc: DocumentResponse) => {
    if (!window.confirm('Delete this document?')) return;
    try {
      await delete_document(doc.id);
      setDocuments(prev => prev.filter(d => d.id !== doc.id));
      setToast('Document deleted');
    } catch (e) { setToast((e as Error).message); }
  };

  const openAssessModal = () => {
    setAssessForm({ claim_id: id!, damage_description: '', estimated_repair_cost: 0, reserve_amount: 0 });
    setShowAssessModal(true);
  };

  const handleAssessSubmit = async () => {
    setSubmitting(true);
    try {
      const created = await create_assessment(assessForm);
      setAssessments(prev => [created, ...prev]);
      setShowAssessModal(false);
      setToast('Assessment created');
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };

  const openSettleModal = () => {
    setSettleForm({ claim_id: id!, settlement_amount: 0, payee_name: '' });
    setShowSettleModal(true);
  };

  const handleSettleSubmit = async () => {
    setSubmitting(true);
    try {
      const created = await create_settlement(settleForm);
      setSettlements(prev => [created, ...prev]);
      setShowSettleModal(false);
      setToast('Settlement created');
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };

  const docColumns: Column<DocumentResponse>[] = [
    { key: 'file_name', header: 'File Name' },
    { key: 'document_type', header: 'Type', render: v => <span className="pill">{String(v).replace('_', ' ')}</span> },
    { key: 'file_size', header: 'Size', render: v => v ? `${Math.round(Number(v) / 1024)} KB` : '-' },
    { key: 'created_at', header: 'Uploaded', render: v => formatDateTime(String(v)) },
  ];

  const assessColumns: Column<AssessmentResponse>[] = [
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'estimated_repair_cost', header: 'Est. Cost', render: v => formatCurrency(Number(v)) },
    { key: 'reserve_amount', header: 'Reserve', render: v => formatCurrency(Number(v)) },
    { key: 'liability_percentage', header: 'Liability %', render: v => v !== null ? `${v}%` : '-' },
    { key: 'created_at', header: 'Created', render: v => formatDate(String(v)) },
  ];

  const settleColumns: Column<SettlementResponse>[] = [
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'settlement_amount', header: 'Amount', render: v => formatCurrency(Number(v)) },
    { key: 'payee_name', header: 'Payee' },
    { key: 'payment_method', header: 'Method', render: v => v ? String(v).toUpperCase() : '-' },
    { key: 'payment_date', header: 'Paid', render: v => v ? formatDate(String(v)) : '-' },
  ];

  if (loading) return <div className="loading">Loading claim details...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!claim) return null;

  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)} style={{ marginBottom: '12px' }}>← Back</button>
          <h1 className="detail-title">Claim {claim.claim_number}</h1>
        </div>
        <div className="action-btns">
          <button className="btn btn-secondary" onClick={openEdit}>Edit Claim</button>
          <button className="btn btn-secondary" onClick={openAssign}>Assign</button>
          <select className="form-select" value={claim.status} onChange={e => handleStatusChange(e.target.value as ClaimStatus)} style={{ width: 'auto' }}>
            {CLAIM_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '24px' }}>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill pill-${claim.status}`}>{claim.status.replace('_', ' ')}</span></div></div>
          <div className="detail-item"><div className="detail-label">Type</div><div className="detail-value"><span className={`pill pill-${claim.claim_type}`}>{claim.claim_type}</span></div></div>
          <div className="detail-item"><div className="detail-label">Policyholder</div><div className="detail-value">{claim.policyholder_name}</div></div>
          <div className="detail-item"><div className="detail-label">Loss Amount</div><div className="detail-value">{formatCurrency(claim.loss_amount)}</div></div>
          <div className="detail-item"><div className="detail-label">Loss Date</div><div className="detail-value">{formatDate(claim.loss_date)}</div></div>
          <div className="detail-item"><div className="detail-label">Location</div><div className="detail-value">{claim.loss_location || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Assigned To</div><div className="detail-value">{claim.assigned_to_name || 'Unassigned'}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{formatDateTime(claim.created_at)}</div></div>
        </div>
        <div className="detail-item" style={{ marginTop: '16px' }}><div className="detail-label">Description</div><div className="detail-value">{claim.loss_description}</div></div>
        {claim.notes && <div className="detail-item" style={{ marginTop: '16px' }}><div className="detail-label">Notes</div><div className="detail-value">{claim.notes}</div></div>}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 className="section-title">Documents</h3>
        <button className="btn btn-primary btn-sm" onClick={openDocModal}>+ Add Document</button>
      </div>
      <div className="card" style={{ marginBottom: '24px' }}>
        <DataTable data={documents} columns={docColumns} actions={row => (
          <button className="icon-btn danger" onClick={() => handleDeleteDoc(row)} title="Delete">🗑️</button>
        )} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 className="section-title">Assessments</h3>
        <button className="btn btn-primary btn-sm" onClick={openAssessModal}>+ Create Assessment</button>
      </div>
      <div className="card" style={{ marginBottom: '24px' }}>
        <DataTable data={assessments} columns={assessColumns} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 className="section-title">Settlements</h3>
        {claim.status === 'approved' && <button className="btn btn-primary btn-sm" onClick={openSettleModal}>+ Create Settlement</button>}
      </div>
      <div className="card">
        <DataTable data={settlements} columns={settleColumns} />
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Claim</h2><button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Loss Description</label><textarea className="form-textarea" value={editForm.loss_description || ''} onChange={e => setEditForm(f => ({ ...f, loss_description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Loss Amount ($)</label><input className="form-input" type="number" min="0" step="0.01" value={editForm.loss_amount || 0} onChange={e => setEditForm(f => ({ ...f, loss_amount: parseFloat(e.target.value) || 0 }))} /></div>
              <div className="form-group"><label className="form-label">Loss Location</label><input className="form-input" value={editForm.loss_location || ''} onChange={e => setEditForm(f => ({ ...f, loss_location: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm(f => ({ ...f, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleEditSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {showAssignModal && (
        <div className="modal-overlay" onClick={() => setShowAssignModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Assign Claim</h2><button className="modal-close" onClick={() => setShowAssignModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Assign To</label><select className="form-select" value={assignUserId} onChange={e => setAssignUserId(e.target.value)}>{users.map(u => <option key={u.id} value={u.id}>{u.first_name} {u.last_name}</option>)}</select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowAssignModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleAssign} disabled={submitting}>{submitting ? 'Assigning...' : 'Assign'}</button></div>
          </div>
        </div>
      )}
      {showDocModal && (
        <div className="modal-overlay" onClick={() => setShowDocModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Add Document</h2><button className="modal-close" onClick={() => setShowDocModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">File Name</label><input className="form-input" value={docForm.file_name} onChange={e => setDocForm(f => ({ ...f, file_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Document Type</label><select className="form-select" value={docForm.document_type} onChange={e => setDocForm(f => ({ ...f, document_type: e.target.value as DocumentType }))}>{DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">File URL</label><input className="form-input" value={docForm.file_url} onChange={e => setDocForm(f => ({ ...f, file_url: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">File Size (bytes)</label><input className="form-input" type="number" value={docForm.file_size || ''} onChange={e => setDocForm(f => ({ ...f, file_size: parseInt(e.target.value) || undefined }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><input className="form-input" value={docForm.description || ''} onChange={e => setDocForm(f => ({ ...f, description: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowDocModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleDocSubmit} disabled={submitting}>{submitting ? 'Adding...' : 'Add'}</button></div>
          </div>
        </div>
      )}
      {showAssessModal && (
        <div className="modal-overlay" onClick={() => setShowAssessModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Create Assessment</h2><button className="modal-close" onClick={() => setShowAssessModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Damage Description</label><textarea className="form-textarea" value={assessForm.damage_description} onChange={e => setAssessForm(f => ({ ...f, damage_description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Estimated Repair Cost ($)</label><input className="form-input" type="number" min="0" step="0.01" value={assessForm.estimated_repair_cost} onChange={e => setAssessForm(f => ({ ...f, estimated_repair_cost: parseFloat(e.target.value) || 0 }))} /></div>
              <div className="form-group"><label className="form-label required">Reserve Amount ($)</label><input className="form-input" type="number" min="0" step="0.01" value={assessForm.reserve_amount} onChange={e => setAssessForm(f => ({ ...f, reserve_amount: parseFloat(e.target.value) || 0 }))} /></div>
              <div className="form-group"><label className="form-label">Liability Percentage</label><input className="form-input" type="number" min="0" max="100" value={assessForm.liability_percentage || ''} onChange={e => setAssessForm(f => ({ ...f, liability_percentage: parseInt(e.target.value) || undefined }))} /></div>
              <div className="form-group"><label className="form-label">Adjuster Notes</label><textarea className="form-textarea" value={assessForm.adjuster_notes || ''} onChange={e => setAssessForm(f => ({ ...f, adjuster_notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowAssessModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleAssessSubmit} disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {showSettleModal && (
        <div className="modal-overlay" onClick={() => setShowSettleModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Create Settlement</h2><button className="modal-close" onClick={() => setShowSettleModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Settlement Amount ($)</label><input className="form-input" type="number" min="0" step="0.01" value={settleForm.settlement_amount} onChange={e => setSettleForm(f => ({ ...f, settlement_amount: parseFloat(e.target.value) || 0 }))} /></div>
              <div className="form-group"><label className="form-label required">Payee Name</label><input className="form-input" value={settleForm.payee_name} onChange={e => setSettleForm(f => ({ ...f, payee_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Payment Method</label><select className="form-select" value={settleForm.payment_method || ''} onChange={e => setSettleForm(f => ({ ...f, payment_method: e.target.value as any || undefined }))}><option value="">Select...</option><option value="ach">ACH</option><option value="wire">Wire</option><option value="check">Check</option></select></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={settleForm.notes || ''} onChange={e => setSettleForm(f => ({ ...f, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowSettleModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSettleSubmit} disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
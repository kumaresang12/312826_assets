import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_customer, update_customer, initiate_kyc, update_kyc_status, list_documents, create_document, verify_document, delete_document } from '../api-client';
import type { CustomerResponse, CustomerUpdateRequest, KYCInitiateRequest, KYCUpdateRequest, DocumentResponse, DocumentCreateRequest, DocumentVerificationRequest } from '../types';
import { KYC_STATUS_OPTIONS, RISK_CATEGORY_OPTIONS, EMPLOYMENT_TYPE_OPTIONS, DOCUMENT_TYPE_OPTIONS, VERIFICATION_STATUS_OPTIONS } from '../types';
export default function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState<CustomerResponse | null>(null);
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showKycInitModal, setShowKycInitModal] = useState(false);
  const [showKycUpdateModal, setShowKycUpdateModal] = useState(false);
  const [showDocModal, setShowDocModal] = useState(false);
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<DocumentResponse | null>(null);
  const [editForm, setEditForm] = useState<CustomerUpdateRequest>({});
  const [kycInitForm, setKycInitForm] = useState<KYCInitiateRequest>({ pan_number: '', aadhar_number: '' });
  const [kycUpdateForm, setKycUpdateForm] = useState<KYCUpdateRequest>({ kyc_status: 'PENDING' });
  const [docForm, setDocForm] = useState<DocumentCreateRequest>({ customer_id: '', document_type: 'IDENTITY', file_name: '', file_url: '' });
  const [verifyForm, setVerifyForm] = useState<DocumentVerificationRequest>({ verification_status: 'VERIFIED' });
  const [saving, setSaving] = useState(false);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [cust, docs] = await Promise.all([get_customer(id), list_documents({ customer_id: id })]);
      setCustomer(cust);
      setDocuments(docs.items);
      setDocForm(prev => ({ ...prev, customer_id: id }));
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [id]);
  const formatCurrency = (val?: number) => val !== undefined ? '₹' + val.toLocaleString('en-IN') : 'N/A';
  const getKycPillClass = (status?: string) => {
    switch (status) { case 'PENDING': return 'pill pill-pending'; case 'IN_PROGRESS': return 'pill pill-in-progress'; case 'VERIFIED': return 'pill pill-verified'; case 'REJECTED': return 'pill pill-rejected'; default: return 'pill'; }
  };
  const getRiskPillClass = (risk?: string) => {
    switch (risk) { case 'LOW': return 'pill pill-low'; case 'MEDIUM': return 'pill pill-medium'; case 'HIGH': return 'pill pill-high'; default: return 'pill'; }
  };
  const getVerifyPillClass = (status?: string) => {
    switch (status) { case 'PENDING': return 'pill pill-pending'; case 'VERIFIED': return 'pill pill-verified'; case 'REJECTED': return 'pill pill-rejected'; default: return 'pill'; }
  };
  const docColumns: Column<DocumentResponse>[] = [
    { key: 'file_name', header: 'File Name', render: (v, row) => <a href={row.file_url} target="_blank" rel="noreferrer">{String(v)}</a> },
    { key: 'document_type', header: 'Type' },
    { key: 'verification_status', header: 'Status', render: (_, row) => <span className={getVerifyPillClass(row.verification_status)}>{row.verification_status || 'N/A'}</span> },
    { key: 'created_at', header: 'Uploaded', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        {row.verification_status === 'PENDING' && <button className="icon-btn" title="Verify" onClick={() => { setSelectedDoc(row); setVerifyForm({ verification_status: 'VERIFIED' }); setShowVerifyModal(true); }}>✓</button>}
        {row.verification_status === 'PENDING' && <button className="icon-btn danger" title="Delete" onClick={() => handleDeleteDoc(row.id)}>🗑️</button>}
      </div>
    )}
  ];
  const handleUpdate = async () => {
    if (!customer) return;
    setSaving(true);
    try {
      const updated = await update_customer(customer.id, editForm);
      setCustomer(updated);
      setShowEditModal(false);
      setToast('Customer updated');
    } catch (e) { setToast((e as Error).message); } finally { setSaving(false); }
  };
  const handleInitKyc = async () => {
    if (!customer) return;
    setSaving(true);
    try {
      const updated = await initiate_kyc(customer.id, kycInitForm);
      setCustomer(updated);
      setShowKycInitModal(false);
      setToast('KYC initiated');
    } catch (e) { setToast((e as Error).message); } finally { setSaving(false); }
  };
  const handleUpdateKyc = async () => {
    if (!customer) return;
    setSaving(true);
    try {
      const updated = await update_kyc_status(customer.id, kycUpdateForm);
      setCustomer(updated);
      setShowKycUpdateModal(false);
      setToast('KYC status updated');
    } catch (e) { setToast((e as Error).message); } finally { setSaving(false); }
  };
  const handleCreateDoc = async () => {
    setSaving(true);
    try {
      await create_document(docForm);
      setShowDocModal(false);
      setDocForm({ customer_id: id || '', document_type: 'IDENTITY', file_name: '', file_url: '' });
      loadData();
      setToast('Document uploaded');
    } catch (e) { setToast((e as Error).message); } finally { setSaving(false); }
  };
  const handleVerifyDoc = async () => {
    if (!selectedDoc) return;
    setSaving(true);
    try {
      await verify_document(selectedDoc.id, verifyForm);
      setShowVerifyModal(false);
      loadData();
      setToast('Document verification updated');
    } catch (e) { setToast((e as Error).message); } finally { setSaving(false); }
  };
  const handleDeleteDoc = async (docId: string) => {
    if (!window.confirm('Delete this document?')) return;
    try {
      await delete_document(docId);
      loadData();
      setToast('Document deleted');
    } catch (e) { setToast((e as Error).message); }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!customer) return <div className="empty-state"><p>Customer not found</p></div>;
  return (
    <div>
      <button className="back-btn" onClick={() => navigate('/customers')}>← Back to Customers</button>
      <div className="page-header">
        <h1 className="page-title">{customer.full_name}</h1>
        <div className="quick-actions">
          <button className="btn btn-primary" onClick={() => { setEditForm({ full_name: customer.full_name, phone_number: customer.phone_number, employment_type: customer.employment_type, annual_income: customer.annual_income, address_line1: customer.address_line1, city: customer.city, state: customer.state, postal_code: customer.postal_code, risk_category: customer.risk_category }); setShowEditModal(true); }}>Edit</button>
          {(!customer.kyc_status || customer.kyc_status === 'PENDING') && <button className="btn btn-secondary" onClick={() => setShowKycInitModal(true)}>Initiate KYC</button>}
          <button className="btn btn-secondary" onClick={() => { setKycUpdateForm({ kyc_status: customer.kyc_status || 'PENDING' }); setShowKycUpdateModal(true); }}>Update KYC</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><label>Customer Number</label><div className="value">{customer.customer_number}</div></div>
          <div className="detail-item"><label>Email</label><div className="value">{customer.email}</div></div>
          <div className="detail-item"><label>Phone</label><div className="value">{customer.phone_number}</div></div>
          <div className="detail-item"><label>Date of Birth</label><div className="value">{customer.date_of_birth}</div></div>
          <div className="detail-item"><label>PAN</label><div className="value">{customer.pan_number || 'N/A'}</div></div>
          <div className="detail-item"><label>Aadhar</label><div className="value">{customer.aadhar_number || 'N/A'}</div></div>
          <div className="detail-item"><label>Address</label><div className="value">{[customer.address_line1, customer.city, customer.state, customer.postal_code].filter(Boolean).join(', ') || 'N/A'}</div></div>
          <div className="detail-item"><label>Employment</label><div className="value">{customer.employment_type || 'N/A'}</div></div>
          <div className="detail-item"><label>Annual Income</label><div className="value">{formatCurrency(customer.annual_income)}</div></div>
          <div className="detail-item"><label>KYC Status</label><div className="value"><span className={getKycPillClass(customer.kyc_status)}>{customer.kyc_status || 'N/A'}</span></div></div>
          <div className="detail-item"><label>Risk Category</label><div className="value"><span className={getRiskPillClass(customer.risk_category)}>{customer.risk_category || 'N/A'}</span></div></div>
          <div className="detail-item"><label>Created</label><div className="value">{new Date(customer.created_at).toLocaleString()}</div></div>
        </div>
      </div>
      <div className="page-header" style={{ marginTop: '1.5rem' }}>
        <h2 className="section-title" style={{ margin: 0, border: 'none', paddingBottom: 0 }}>Documents</h2>
        <button className="btn btn-primary btn-sm" onClick={() => setShowDocModal(true)}>+ Add Document</button>
      </div>
      <div className="card">
        <DataTable data={documents} columns={docColumns} keyField="id" />
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2>Edit Customer</h2><button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="required">Full Name</label><input value={editForm.full_name || ''} onChange={e => setEditForm({ ...editForm, full_name: e.target.value })} /></div>
              <div className="form-group"><label className="required">Phone</label><input value={editForm.phone_number || ''} onChange={e => setEditForm({ ...editForm, phone_number: e.target.value })} /></div>
              <div className="form-group"><label>Employment Type</label><select value={editForm.employment_type || ''} onChange={e => setEditForm({ ...editForm, employment_type: e.target.value as any || undefined })}><option value="">Select...</option>{EMPLOYMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label>Annual Income</label><input type="number" value={editForm.annual_income || ''} onChange={e => setEditForm({ ...editForm, annual_income: e.target.value ? Number(e.target.value) : undefined })} /></div>
              <div className="form-group"><label>Address</label><input value={editForm.address_line1 || ''} onChange={e => setEditForm({ ...editForm, address_line1: e.target.value })} /></div>
              <div className="form-group"><label>City</label><input value={editForm.city || ''} onChange={e => setEditForm({ ...editForm, city: e.target.value })} /></div>
              <div className="form-group"><label>State</label><input value={editForm.state || ''} onChange={e => setEditForm({ ...editForm, state: e.target.value })} /></div>
              <div className="form-group"><label>Postal Code</label><input value={editForm.postal_code || ''} onChange={e => setEditForm({ ...editForm, postal_code: e.target.value })} /></div>
              <div className="form-group"><label>Risk Category</label><select value={editForm.risk_category || ''} onChange={e => setEditForm({ ...editForm, risk_category: e.target.value as any || undefined })}><option value="">Select...</option>{RISK_CATEGORY_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}</select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {showKycInitModal && (
        <div className="modal-overlay" onClick={() => setShowKycInitModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2>Initiate KYC</h2><button className="modal-close" onClick={() => setShowKycInitModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="required">PAN Number</label><input value={kycInitForm.pan_number} onChange={e => setKycInitForm({ ...kycInitForm, pan_number: e.target.value })} maxLength={10} /></div>
              <div className="form-group"><label className="required">Aadhar Number</label><input value={kycInitForm.aadhar_number} onChange={e => setKycInitForm({ ...kycInitForm, aadhar_number: e.target.value })} maxLength={12} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowKycInitModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleInitKyc} disabled={saving}>{saving ? 'Initiating...' : 'Initiate'}</button></div>
          </div>
        </div>
      )}
      {showKycUpdateModal && (
        <div className="modal-overlay" onClick={() => setShowKycUpdateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2>Update KYC Status</h2><button className="modal-close" onClick={() => setShowKycUpdateModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="required">KYC Status</label><select value={kycUpdateForm.kyc_status} onChange={e => setKycUpdateForm({ ...kycUpdateForm, kyc_status: e.target.value as any })}>{KYC_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label>Notes</label><textarea value={kycUpdateForm.verification_notes || ''} onChange={e => setKycUpdateForm({ ...kycUpdateForm, verification_notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowKycUpdateModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdateKyc} disabled={saving}>{saving ? 'Saving...' : 'Update'}</button></div>
          </div>
        </div>
      )}
      {showDocModal && (
        <div className="modal-overlay" onClick={() => setShowDocModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2>Add Document</h2><button className="modal-close" onClick={() => setShowDocModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="required">Document Type</label><select value={docForm.document_type} onChange={e => setDocForm({ ...docForm, document_type: e.target.value as any })}>{DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="required">File Name</label><input value={docForm.file_name} onChange={e => setDocForm({ ...docForm, file_name: e.target.value })} /></div>
              <div className="form-group"><label className="required">File URL</label><input value={docForm.file_url} onChange={e => setDocForm({ ...docForm, file_url: e.target.value })} /></div>
              <div className="form-group"><label>File Size (bytes)</label><input type="number" value={docForm.file_size_bytes || ''} onChange={e => setDocForm({ ...docForm, file_size_bytes: e.target.value ? Number(e.target.value) : undefined })} /></div>
              <div className="form-group"><label>MIME Type</label><input value={docForm.mime_type || ''} onChange={e => setDocForm({ ...docForm, mime_type: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowDocModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreateDoc} disabled={saving}>{saving ? 'Uploading...' : 'Upload'}</button></div>
          </div>
        </div>
      )}
      {showVerifyModal && selectedDoc && (
        <div className="modal-overlay" onClick={() => setShowVerifyModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2>Verify Document</h2><button className="modal-close" onClick={() => setShowVerifyModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="required">Status</label><select value={verifyForm.verification_status} onChange={e => setVerifyForm({ ...verifyForm, verification_status: e.target.value as any })}><option value="VERIFIED">VERIFIED</option><option value="REJECTED">REJECTED</option></select></div>
              <div className="form-group"><label>Notes</label><textarea value={verifyForm.verification_notes || ''} onChange={e => setVerifyForm({ ...verifyForm, verification_notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowVerifyModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleVerifyDoc} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}
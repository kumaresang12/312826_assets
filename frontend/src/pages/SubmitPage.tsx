import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_borrower, update_borrower, list_loan_applications, list_documents, create_loan_application, create_document, verify_document } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { Borrower, BorrowerUpdate, LoanApplication, Document, LoanApplicationCreate, DocumentCreate, DocumentVerificationRequest, BORROWER_STATUS_OPTIONS, EMPLOYMENT_STATUS_OPTIONS, LOAN_TYPE_OPTIONS, DOCUMENT_TYPE_OPTIONS, VERIFICATION_STATUS_OPTIONS } from '../types';
export default function BorrowerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [borrower, setBorrower] = useState<Borrower | null>(null);
  const [applications, setApplications] = useState<LoanApplication[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAppModal, setShowAppModal] = useState(false);
  const [showDocModal, setShowDocModal] = useState(false);
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [verifyingDoc, setVerifyingDoc] = useState<Document | null>(null);
  const [editData, setEditData] = useState<BorrowerUpdate>({});
  const [appData, setAppData] = useState<LoanApplicationCreate>({ borrower_id: '', loan_type: 'personal', amount_requested: 10000, term_months: 36, purpose: '' });
  const [docData, setDocData] = useState<DocumentCreate>({ borrower_id: '', document_type: 'id_proof', file_name: '', file_url: '', file_size_bytes: 0, mime_type: 'application/pdf' });
  const [verifyData, setVerifyData] = useState<DocumentVerificationRequest>({ status: 'verified', verified_by: '', verification_notes: '' });
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [b, apps, docs] = await Promise.all([get_borrower(id), list_loan_applications({ borrower_id: id, page_size: 100 }), list_documents({ borrower_id: id, page_size: 100 })]);
      setBorrower(b);
      setApplications(apps.items);
      setDocuments(docs.items);
      setAppData(d => ({ ...d, borrower_id: id }));
      setDocData(d => ({ ...d, borrower_id: id }));
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [id]);
  const handleEdit = async () => {
    if (!id) return;
    try {
      await update_borrower(id, editData);
      setShowEditModal(false);
      loadData();
      showToast('Borrower updated successfully');
    } catch (e) { showToast((e as Error).message); }
  };
  const handleCreateApp = async () => {
    try {
      await create_loan_application(appData);
      setShowAppModal(false);
      loadData();
      showToast('Application created successfully');
    } catch (e) { showToast((e as Error).message); }
  };
  const handleCreateDoc = async () => {
    try {
      await create_document(docData);
      setShowDocModal(false);
      loadData();
      showToast('Document uploaded successfully');
    } catch (e) { showToast((e as Error).message); }
  };
  const handleVerify = async () => {
    if (!verifyingDoc) return;
    try {
      await verify_document(verifyingDoc.id, verifyData);
      setShowVerifyModal(false);
      setVerifyingDoc(null);
      loadData();
      showToast('Document verified');
    } catch (e) { showToast((e as Error).message); }
  };
  const openEditModal = () => {
    if (!borrower) return;
    setEditData({ first_name: borrower.first_name, last_name: borrower.last_name, email: borrower.email, phone: borrower.phone, address_line1: borrower.address_line1, address_line2: borrower.address_line2, city: borrower.city, state: borrower.state, zip_code: borrower.zip_code, employment_status: borrower.employment_status, annual_income: borrower.annual_income, status: borrower.status });
    setShowEditModal(true);
  };
  const openVerifyModal = (doc: Document) => {
    setVerifyingDoc(doc);
    setVerifyData({ status: 'verified', verified_by: '', verification_notes: '' });
    setShowVerifyModal(true);
  };
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const formatCurrency = (val: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US');
  const getStatusPill = (status: string) => {
    const cls = status === 'active' ? 'pill-green' : status === 'inactive' ? 'pill-gray' : 'pill-red';
    return <span className={`pill ${cls}`}>{status}</span>;
  };
  const getAppStatusPill = (status: string) => {
    const map: Record<string, string> = { draft: 'pill-gray', submitted: 'pill-blue', under_review: 'pill-yellow', approved: 'pill-green', rejected: 'pill-red', disbursed: 'pill-purple' };
    return <span className={`pill ${map[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };
  const getDocStatusPill = (status: string) => {
    const map: Record<string, string> = { pending: 'pill-yellow', verified: 'pill-green', rejected: 'pill-red' };
    return <span className={`pill ${map[status] || 'pill-gray'}`}>{status}</span>;
  };
  const getEmploymentDisplay = (s: string) => {
    const map: Record<string, string> = { employed: 'Employed', self_employed: 'Self-Employed', unemployed: 'Unemployed', retired: 'Retired' };
    return map[s] || s;
  };
  const appColumns: Column<LoanApplication>[] = [
    { key: 'application_number', header: 'App #' },
    { key: 'loan_type', header: 'Type' },
    { key: 'amount_requested', header: 'Amount', render: (v) => formatCurrency(Number(v)) },
    { key: 'status', header: 'Status', render: (v) => getAppStatusPill(String(v)) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <button className="icon-btn" onClick={() => navigate(`/applications/${row.id}`)}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
      </button>
    )}
  ];
  const docColumns: Column<Document>[] = [
    { key: 'file_name', header: 'File Name' },
    { key: 'document_type', header: 'Type', render: (v) => String(v).replace('_', ' ') },
    { key: 'status', header: 'Status', render: (v) => getDocStatusPill(String(v)) },
    { key: 'created_at', header: 'Uploaded', render: (v) => formatDate(String(v)) },
    { key: 'verified_by', header: 'Verified By', render: (v) => v || '-' },
    { key: 'id', header: 'Actions', render: (_, row) => row.status === 'pending' ? (
      <button className="icon-btn" title="Verify" onClick={() => openVerifyModal(row)}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
      </button>
    ) : null }
  ];
  if (loading) return <div className="loading">Loading borrower...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!borrower) return <div className="error-message">Borrower not found</div>;
  return (
    <div>
      <div className="detail-header">
        <h2>{borrower.first_name} {borrower.last_name}</h2>
        <div className="detail-header-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
          <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <h3>Personal Information</h3>
          <div className="detail-item"><label>Email</label><span>{borrower.email}</span></div>
          <div className="detail-item"><label>Phone</label><span>{borrower.phone}</span></div>
          <div className="detail-item"><label>Date of Birth</label><span>{formatDate(borrower.date_of_birth)}</span></div>
          <div className="detail-item"><label>SSN (Last 4)</label><span>****{borrower.ssn_last_four}</span></div>
          <div className="detail-item"><label>Status</label><span>{getStatusPill(borrower.status)}</span></div>
        </div>
        <div className="detail-section">
          <h3>Address</h3>
          <div className="detail-item"><label>Address</label><span>{borrower.address_line1}{borrower.address_line2 && `, ${borrower.address_line2}`}</span></div>
          <div className="detail-item"><label>City</label><span>{borrower.city}</span></div>
          <div className="detail-item"><label>State</label><span>{borrower.state}</span></div>
          <div className="detail-item"><label>Zip Code</label><span>{borrower.zip_code}</span></div>
        </div>
        <div className="detail-section">
          <h3>Financial Information</h3>
          <div className="detail-item"><label>Employment Status</label><span>{getEmploymentDisplay(borrower.employment_status)}</span></div>
          <div className="detail-item"><label>Annual Income</label><span>{formatCurrency(borrower.annual_income)}</span></div>
          <div className="detail-item"><label>Credit Score</label><span>{borrower.credit_score ?? 'N/A'}</span></div>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header"><span className="card-title">Loan Applications</span><button className="btn btn-primary btn-sm" onClick={() => setShowAppModal(true)}>+ New Application</button></div>
        {applications.length === 0 ? <div className="card-body"><p style={{ color: 'var(--gray-500)' }}>No applications yet</p></div> : <DataTable data={applications} columns={appColumns} keyField="id" />}
      </div>
      <div className="card">
        <div className="card-header"><span className="card-title">Documents</span><button className="btn btn-primary btn-sm" onClick={() => setShowDocModal(true)}>+ Upload Document</button></div>
        {documents.length === 0 ? <div className="card-body"><p style={{ color: 'var(--gray-500)' }}>No documents yet</p></div> : <DataTable data={documents} columns={docColumns} keyField="id" />}
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Edit Borrower</span><button className="modal-close" onClick={() => setShowEditModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label>First Name <span className="required">*</span></label><input className="form-input" value={editData.first_name || ''} onChange={e => setEditData(d => ({ ...d, first_name: e.target.value }))} /></div>
                <div className="form-group"><label>Last Name <span className="required">*</span></label><input className="form-input" value={editData.last_name || ''} onChange={e => setEditData(d => ({ ...d, last_name: e.target.value }))} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Email <span className="required">*</span></label><input className="form-input" value={editData.email || ''} onChange={e => setEditData(d => ({ ...d, email: e.target.value }))} /></div>
                <div className="form-group"><label>Phone <span className="required">*</span></label><input className="form-input" value={editData.phone || ''} onChange={e => setEditData(d => ({ ...d, phone: e.target.value }))} /></div>
              </div>
              <div className="form-group"><label>Address Line 1</label><input className="form-input" value={editData.address_line1 || ''} onChange={e => setEditData(d => ({ ...d, address_line1: e.target.value }))} /></div>
              <div className="form-group"><label>Address Line 2</label><input className="form-input" value={editData.address_line2 || ''} onChange={e => setEditData(d => ({ ...d, address_line2: e.target.value }))} /></div>
              <div className="form-row">
                <div className="form-group"><label>City</label><input className="form-input" value={editData.city || ''} onChange={e => setEditData(d => ({ ...d, city: e.target.value }))} /></div>
                <div className="form-group"><label>State</label><input className="form-input" value={editData.state || ''} onChange={e => setEditData(d => ({ ...d, state: e.target.value }))} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Zip Code</label><input className="form-input" value={editData.zip_code || ''} onChange={e => setEditData(d => ({ ...d, zip_code: e.target.value }))} /></div>
                <div className="form-group"><label>Status</label><select className="form-select" value={editData.status || ''} onChange={e => setEditData(d => ({ ...d, status: e.target.value as typeof editData.status }))}>{BORROWER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Employment</label><select className="form-select" value={editData.employment_status || ''} onChange={e => setEditData(d => ({ ...d, employment_status: e.target.value as typeof editData.employment_status }))}>{EMPLOYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{getEmploymentDisplay(s)}</option>)}</select></div>
                <div className="form-group"><label>Annual Income</label><input type="number" className="form-input" value={editData.annual_income || 0} onChange={e => setEditData(d => ({ ...d, annual_income: Number(e.target.value) }))} /></div>
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleEdit}>Save</button></div>
          </div>
        </div>
      )}
      {showAppModal && (
        <div className="modal-overlay" onClick={() => setShowAppModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">New Application</span><button className="modal-close" onClick={() => setShowAppModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label>Loan Type <span className="required">*</span></label><select className="form-select" value={appData.loan_type} onChange={e => setAppData(d => ({ ...d, loan_type: e.target.value as typeof appData.loan_type }))}>{LOAN_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-row">
                <div className="form-group"><label>Amount <span className="required">*</span></label><input type="number" className="form-input" value={appData.amount_requested} onChange={e => setAppData(d => ({ ...d, amount_requested: Number(e.target.value) }))} /></div>
                <div className="form-group"><label>Term (months) <span className="required">*</span></label><input type="number" className="form-input" value={appData.term_months} onChange={e => setAppData(d => ({ ...d, term_months: Number(e.target.value) }))} /></div>
              </div>
              <div className="form-group"><label>Purpose <span className="required">*</span></label><textarea className="form-textarea" value={appData.purpose} onChange={e => setAppData(d => ({ ...d, purpose: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowAppModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreateApp}>Create</button></div>
          </div>
        </div>
      )}
      {showDocModal && (
        <div className="modal-overlay" onClick={() => setShowDocModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Upload Document</span><button className="modal-close" onClick={() => setShowDocModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label>Document Type <span className="required">*</span></label><select className="form-select" value={docData.document_type} onChange={e => setDocData(d => ({ ...d, document_type: e.target.value as typeof docData.document_type }))}>{DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label>File Name <span className="required">*</span></label><input className="form-input" value={docData.file_name} onChange={e => setDocData(d => ({ ...d, file_name: e.target.value }))} /></div>
              <div className="form-group"><label>File URL <span className="required">*</span></label><input className="form-input" value={docData.file_url} onChange={e => setDocData(d => ({ ...d, file_url: e.target.value }))} /></div>
              <div className="form-row">
                <div className="form-group"><label>File Size (bytes)</label><input type="number" className="form-input" value={docData.file_size_bytes} onChange={e => setDocData(d => ({ ...d, file_size_bytes: Number(e.target.value) }))} /></div>
                <div className="form-group"><label>MIME Type</label><input className="form-input" value={docData.mime_type} onChange={e => setDocData(d => ({ ...d, mime_type: e.target.value }))} /></div>
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowDocModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreateDoc}>Upload</button></div>
          </div>
        </div>
      )}
      {showVerifyModal && verifyingDoc && (
        <div className="modal-overlay" onClick={() => setShowVerifyModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Verify Document</span><button className="modal-close" onClick={() => setShowVerifyModal(false)}>×</button></div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem' }}>Document: <strong>{verifyingDoc.file_name}</strong></p>
              <div className="form-group"><label>Status <span className="required">*</span></label><select className="form-select" value={verifyData.status} onChange={e => setVerifyData(d => ({ ...d, status: e.target.value as typeof verifyData.status }))}>{VERIFICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label>Verified By <span className="required">*</span></label><input className="form-input" value={verifyData.verified_by} onChange={e => setVerifyData(d => ({ ...d, verified_by: e.target.value }))} /></div>
              <div className="form-group"><label>Notes</label><textarea className="form-textarea" value={verifyData.verification_notes || ''} onChange={e => setVerifyData(d => ({ ...d, verification_notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowVerifyModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleVerify}>Verify</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
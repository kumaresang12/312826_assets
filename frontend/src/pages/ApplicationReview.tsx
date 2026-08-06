import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  FileText,
  Download,
  CheckCircle,
  XCircle,
  AlertTriangle,
  CreditCard,
  Plus,
} from 'lucide-react';
import { Layout, StatusBadge, LoadingOverlay, Alert, Modal } from '../components';
import {
  getApplication,
  getOfficers,
  initiateCreditCheck,
  approveApplication,
  rejectApplication,
  escalateApplication,
  updateDocumentStatus,
  requestDocuments,
  createNote,
} from '../api-client';
import type {
  ApplicationDetail,
  LoanOfficer,
  ApprovalRequest,
  RejectionRequest,
  DocumentRequestCreate,
  RejectionReason,
  DocumentCategory,
} from '../types';

export function ApplicationReviewPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [application, setApplication] = useState<ApplicationDetail | null>(null);
  const [officer, setOfficer] = useState<LoanOfficer | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'documents' | 'credit' | 'notes'>('overview');

  // Modal states
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showEscalateModal, setShowEscalateModal] = useState(false);
  const [showRequestDocsModal, setShowRequestDocsModal] = useState(false);
  const [showAddNoteModal, setShowAddNoteModal] = useState(false);

  // Form states
  const [approvalForm, setApprovalForm] = useState<Partial<ApprovalRequest>>({
    approved_amount: 0,
    approved_rate: 0,
    approved_tenure_months: 0,
    conditions: '',
  });
  const [rejectionForm, setRejectionForm] = useState<Partial<RejectionRequest>>({
    reason: 'INSUFFICIENT_INCOME',
    additional_comments: '',
  });
  const [escalationReason, setEscalationReason] = useState('');
  const [docRequest, setDocRequest] = useState<Partial<DocumentRequestCreate>>({
    category: 'ID_PROOF',
    instructions: '',
    deadline: '',
  });
  const [newNote, setNewNote] = useState('');
  const [processing, setProcessing] = useState(false);
  const [checkingCredit, setCheckingCredit] = useState(false);

  useEffect(() => {
    async function loadData() {
      if (!id) return;
      try {
        const [appData, officers] = await Promise.all([
          getApplication(id),
          getOfficers(),
        ]);
        setApplication(appData);
        if (officers.length > 0) {
          setOfficer(officers[0]);
          // Pre-fill approval form
          setApprovalForm({
            approved_amount: parseFloat(appData.requested_amount),
            approved_rate: parseFloat(appData.indicative_rate || '12'),
            approved_tenure_months: appData.requested_tenure_months,
          });
        }
      } catch (err) {
        setError('Failed to load application');
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [id]);

  const handleInitiateCreditCheck = async () => {
    if (!id || !officer) return;
    setCheckingCredit(true);
    try {
      await initiateCreditCheck(id, officer.id);
      // Reload application
      const appData = await getApplication(id);
      setApplication(appData);
      setActiveTab('credit');
    } catch (err) {
      console.error('Credit check failed:', err);
    } finally {
      setCheckingCredit(false);
    }
  };

  const handleApprove = async () => {
    if (!id || !officer || !approvalForm.approved_amount) return;
    setProcessing(true);
    try {
      await approveApplication(id, {
        officer_id: officer.id,
        approved_amount: approvalForm.approved_amount!,
        approved_rate: approvalForm.approved_rate!,
        approved_tenure_months: approvalForm.approved_tenure_months!,
        conditions: approvalForm.conditions,
      });
      navigate('/officer/queue');
    } catch (err) {
      console.error('Approval failed:', err);
    } finally {
      setProcessing(false);
      setShowApproveModal(false);
    }
  };

  const handleReject = async () => {
    if (!id || !officer || !rejectionForm.reason) return;
    setProcessing(true);
    try {
      await rejectApplication(id, {
        officer_id: officer.id,
        reason: rejectionForm.reason as RejectionReason,
        additional_comments: rejectionForm.additional_comments,
      });
      navigate('/officer/queue');
    } catch (err) {
      console.error('Rejection failed:', err);
    } finally {
      setProcessing(false);
      setShowRejectModal(false);
    }
  };

  const handleEscalate = async () => {
    if (!id || !officer || !escalationReason) return;
    setProcessing(true);
    try {
      await escalateApplication(id, {
        officer_id: officer.id,
        reason: escalationReason,
      });
      navigate('/officer/queue');
    } catch (err) {
      console.error('Escalation failed:', err);
    } finally {
      setProcessing(false);
      setShowEscalateModal(false);
    }
  };

  const handleRequestDocs = async () => {
    if (!id || !officer || !docRequest.category || !docRequest.instructions || !docRequest.deadline) return;
    setProcessing(true);
    try {
      await requestDocuments(id, officer.id, docRequest as DocumentRequestCreate);
      // Reload application
      const appData = await getApplication(id);
      setApplication(appData);
      setShowRequestDocsModal(false);
      setDocRequest({ category: 'ID_PROOF', instructions: '', deadline: '' });
    } catch (err) {
      console.error('Request docs failed:', err);
    } finally {
      setProcessing(false);
    }
  };

  const handleAddNote = async () => {
    if (!id || !officer || !newNote) return;
    setProcessing(true);
    try {
      await createNote(id, {
        content: newNote,
        created_by: officer.id,
      });
      // Reload application
      const appData = await getApplication(id);
      setApplication(appData);
      setShowAddNoteModal(false);
      setNewNote('');
    } catch (err) {
      console.error('Add note failed:', err);
    } finally {
      setProcessing(false);
    }
  };

  const handleVerifyDocument = async (docId: string, verified: boolean) => {
    if (!officer) return;
    try {
      await updateDocumentStatus(docId, {
        status: verified ? 'VERIFIED' : 'REJECTED',
        verified_by: officer.id,
        rejection_reason: verified ? undefined : 'Document not acceptable',
      });
      // Reload application
      const appData = await getApplication(id!);
      setApplication(appData);
    } catch (err) {
      console.error('Document verification failed:', err);
    }
  };

  const currentUser = officer
    ? {
        name: `${officer.first_name} ${officer.last_name}`,
        email: officer.email,
        role: officer.role,
      }
    : {
        name: 'Loan Officer',
        email: 'officer@lmp.com',
        role: 'SENIOR',
      };

  if (loading) {
    return (
      <Layout userType="officer" title="Review Application" currentUser={currentUser}>
        <LoadingOverlay />
      </Layout>
    );
  }

  if (error || !application) {
    return (
      <Layout userType="officer" title="Review Application" currentUser={currentUser}>
        <Alert type="error">{error || 'Application not found'}</Alert>
        <Link to="/officer/queue" className="btn btn-secondary mt-4">
          <ArrowLeft size={16} />
          Back to Queue
        </Link>
      </Layout>
    );
  }

  const canTakeAction =
    application.status !== 'APPROVED' &&
    application.status !== 'REJECTED' &&
    application.status !== 'DISBURSED' &&
    application.status !== 'CLOSED' &&
    application.status !== 'DRAFT';

  return (
    <Layout
      userType="officer"
      title={`Review: ${application.id.slice(0, 8).toUpperCase()}`}
      subtitle={`${application.loan_type} Loan - ${application.customer?.first_name} ${application.customer?.last_name}`}
      currentUser={currentUser}
      headerActions={
        <Link to="/officer/queue" className="btn btn-secondary">
          <ArrowLeft size={16} />
          Back to Queue
        </Link>
      }
    >
      {/* Status Banner */}
      <div className="flex items-center justify-between mb-6 p-4" style={{ background: 'var(--bg-primary)', borderRadius: 'var(--radius-xl)', border: '1px solid var(--border-color)' }}>
        <div className="flex items-center gap-4">
          <StatusBadge status={application.status} />
          {application.sla_deadline && (
            <span className="text-sm text-secondary">
              SLA: {new Date(application.sla_deadline).toLocaleDateString()}
            </span>
          )}
        </div>
        {canTakeAction && (
          <div className="flex gap-2">
            {!application.credit_check && (
              <button
                className="btn btn-secondary"
                onClick={handleInitiateCreditCheck}
                disabled={checkingCredit}
              >
                <CreditCard size={16} />
                {checkingCredit ? 'Checking...' : 'Run Credit Check'}
              </button>
            )}
            <button
              className="btn btn-secondary"
              onClick={() => setShowRequestDocsModal(true)}
            >
              <FileText size={16} />
              Request Docs
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => setShowEscalateModal(true)}
            >
              <AlertTriangle size={16} />
              Escalate
            </button>
            <button
              className="btn btn-danger"
              onClick={() => setShowRejectModal(true)}
            >
              <XCircle size={16} />
              Reject
            </button>
            <button
              className="btn btn-success"
              onClick={() => setShowApproveModal(true)}
            >
              <CheckCircle size={16} />
              Approve
            </button>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="tabs">
        <button
          className={`tab ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          Overview
        </button>
        <button
          className={`tab ${activeTab === 'documents' ? 'active' : ''}`}
          onClick={() => setActiveTab('documents')}
        >
          Documents ({application.documents.length})
        </button>
        <button
          className={`tab ${activeTab === 'credit' ? 'active' : ''}`}
          onClick={() => setActiveTab('credit')}
        >
          Credit Check
        </button>
        <button
          className={`tab ${activeTab === 'notes' ? 'active' : ''}`}
          onClick={() => setActiveTab('notes')}
        >
          Notes ({application.notes.length})
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="flex gap-6" style={{ flexWrap: 'wrap' }}>
          {/* Loan Details */}
          <div style={{ flex: '1', minWidth: '350px' }}>
            <div className="card mb-6">
              <div className="card-header">
                <h3 className="card-title">Loan Details</h3>
              </div>
              <div className="card-body">
                <div className="form-row mb-4">
                  <div>
                    <div className="text-sm text-secondary">Loan Type</div>
                    <div className="font-semibold">{application.loan_type}</div>
                  </div>
                  <div>
                    <div className="text-sm text-secondary">Requested Amount</div>
                    <div className="font-semibold text-xl">
                      ${parseFloat(application.requested_amount).toLocaleString()}
                    </div>
                  </div>
                </div>
                <div className="form-row mb-4">
                  <div>
                    <div className="text-sm text-secondary">Tenure</div>
                    <div className="font-semibold">
                      {application.requested_tenure_months} months
                    </div>
                  </div>
                  <div>
                    <div className="text-sm text-secondary">Indicative Rate</div>
                    <div className="font-semibold">{application.indicative_rate}% APR</div>
                  </div>
                </div>
                {application.purpose && (
                  <div>
                    <div className="text-sm text-secondary">Purpose</div>
                    <div>{application.purpose}</div>
                  </div>
                )}
              </div>
            </div>

            {/* Customer Details */}
            {application.customer && (
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">Customer Information</h3>
                </div>
                <div className="card-body">
                  <div className="flex items-center gap-4 mb-4 pb-4" style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <div className="avatar avatar-lg">
                      {application.customer.first_name.charAt(0)}
                    </div>
                    <div>
                      <div className="font-semibold text-lg">
                        {application.customer.first_name} {application.customer.last_name}
                      </div>
                      <div className="text-sm text-secondary">{application.customer.email}</div>
                    </div>
                  </div>
                  <div className="form-row mb-3">
                    <div>
                      <div className="text-sm text-secondary">Phone</div>
                      <div className="font-medium">{application.customer.phone}</div>
                    </div>
                    <div>
                      <div className="text-sm text-secondary">PAN Number</div>
                      <div className="font-medium">{application.customer.pan_number || 'N/A'}</div>
                    </div>
                  </div>
                  <div className="form-row mb-3">
                    <div>
                      <div className="text-sm text-secondary">Employment</div>
                      <div className="font-medium">
                        {application.customer.employment_type?.replace('_', ' ') || 'N/A'}
                      </div>
                    </div>
                    <div>
                      <div className="text-sm text-secondary">Monthly Income</div>
                      <div className="font-medium">
                        {application.customer.monthly_income
                          ? `$${parseFloat(application.customer.monthly_income).toLocaleString()}`
                          : 'N/A'}
                      </div>
                    </div>
                  </div>
                  <div>
                    <div className="text-sm text-secondary">Employer</div>
                    <div className="font-medium">{application.customer.employer_name || 'N/A'}</div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Timeline */}
          <div style={{ flex: '0 0 320px', minWidth: '280px' }}>
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Application Timeline</h3>
              </div>
              <div className="card-body">
                <div className="timeline">
                  {application.status_logs.map((log, index) => (
                    <div key={log.id} className="timeline-item">
                      <div
                        className="timeline-dot"
                        style={{
                          background:
                            index === application.status_logs.length - 1
                              ? 'var(--color-primary-500)'
                              : 'var(--color-gray-400)',
                        }}
                      />
                      <div className="timeline-content">
                        <div className="timeline-title">
                          {log.to_status.replace('_', ' ')}
                        </div>
                        <div className="timeline-time">
                          {new Date(log.changed_at).toLocaleString()}
                        </div>
                        {log.comments && (
                          <div className="timeline-description">{log.comments}</div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'documents' && (
        <div className="card">
          <div className="card-header flex items-center justify-between">
            <h3 className="card-title">Uploaded Documents</h3>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => setShowRequestDocsModal(true)}
            >
              <Plus size={16} />
              Request Document
            </button>
          </div>
          <div className="card-body">
            {application.documents.length === 0 ? (
              <div className="empty-state">
                <FileText className="empty-state-icon" />
                <h3 className="empty-state-title">No documents uploaded</h3>
                <p className="empty-state-description">
                  Request documents from the customer to continue the review.
                </p>
              </div>
            ) : (
              <div className="document-list">
                {application.documents.map((doc) => (
                  <div key={doc.id} className="document-item">
                    <div className="document-item-info">
                      <div className="document-item-icon">
                        <FileText size={20} />
                      </div>
                      <div>
                        <div className="document-item-name">{doc.filename}</div>
                        <div className="document-item-meta">
                          {doc.category.replace('_', ' ')} •{' '}
                          {(doc.file_size / 1024).toFixed(1)} KB •{' '}
                          Uploaded {new Date(doc.uploaded_at).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                    <div className="document-item-actions">
                      <span
                        className={`badge ${
                          doc.status === 'VERIFIED'
                            ? 'badge-green'
                            : doc.status === 'REJECTED'
                            ? 'badge-red'
                            : 'badge-yellow'
                        }`}
                      >
                        {doc.status}
                      </span>
                      <button className="btn btn-ghost btn-sm">
                        <Download size={16} />
                      </button>
                      {doc.status === 'PENDING' && (
                        <>
                          <button
                            className="btn btn-success btn-sm"
                            onClick={() => handleVerifyDocument(doc.id, true)}
                          >
                            <CheckCircle size={16} />
                          </button>
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => handleVerifyDocument(doc.id, false)}
                          >
                            <XCircle size={16} />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Pending Document Requests */}
            {application.document_requests.filter((r) => !r.fulfilled).length > 0 && (
              <div className="mt-6">
                <h4 className="font-semibold mb-3">Pending Requests</h4>
                {application.document_requests
                  .filter((r) => !r.fulfilled)
                  .map((req) => (
                    <div key={req.id} className="alert alert-warning mb-2">
                      <AlertTriangle className="alert-icon" />
                      <div className="alert-content">
                        <div className="alert-title">{req.category.replace('_', ' ')}</div>
                        <div className="alert-description">
                          {req.instructions}
                          <br />
                          <span className="text-xs">Due: {new Date(req.deadline).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'credit' && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Credit Check Results</h3>
          </div>
          <div className="card-body">
            {!application.credit_check ? (
              <div className="empty-state">
                <CreditCard className="empty-state-icon" />
                <h3 className="empty-state-title">No credit check performed</h3>
                <p className="empty-state-description">
                  Initiate a credit check to assess the applicant's creditworthiness.
                </p>
                <button
                  className="btn btn-primary"
                  onClick={handleInitiateCreditCheck}
                  disabled={checkingCredit}
                >
                  <CreditCard size={16} />
                  {checkingCredit ? 'Running Check...' : 'Run Credit Check'}
                </button>
              </div>
            ) : (
              <div className="flex gap-6" style={{ flexWrap: 'wrap' }}>
                {/* Credit Score */}
                <div className="credit-score-gauge">
                  <div className="credit-score-value">
                    {application.credit_check.credit_score}
                  </div>
                  <div className={`credit-score-band font-semibold ${application.credit_check.score_band.toLowerCase()}`}>
                    {application.credit_check.score_band}
                  </div>
                  <div className="text-sm text-secondary mt-2">Credit Score</div>
                </div>

                {/* Risk Indicator */}
                <div style={{ flex: 1, minWidth: '250px' }}>
                  <div className={`risk-indicator ${application.credit_check.risk_recommendation.toLowerCase()}`}>
                    <div>
                      <div className="risk-indicator-score">
                        {application.credit_check.risk_score.toFixed(1)}
                      </div>
                      <div className="risk-indicator-label">Risk Score (0-100)</div>
                    </div>
                    <div className="ml-auto">
                      <span
                        className={`badge ${
                          application.credit_check.risk_recommendation === 'APPROVE'
                            ? 'badge-green'
                            : application.credit_check.risk_recommendation === 'MANUAL_REVIEW'
                            ? 'badge-yellow'
                            : 'badge-red'
                        }`}
                      >
                        {application.credit_check.risk_recommendation.replace('_', ' ')}
                      </span>
                    </div>
                  </div>

                  <div className="mt-6">
                    <h4 className="font-semibold mb-3">Credit Report Details</h4>
                    <div className="form-row mb-2">
                      <div>
                        <div className="text-sm text-secondary">Active Accounts</div>
                        <div className="font-medium">{application.credit_check.active_accounts}</div>
                      </div>
                      <div>
                        <div className="text-sm text-secondary">Total Outstanding</div>
                        <div className="font-medium">
                          ${parseFloat(application.credit_check.total_outstanding).toLocaleString()}
                        </div>
                      </div>
                    </div>
                    <div className="form-row mb-2">
                      <div>
                        <div className="text-sm text-secondary">On-Time Payments</div>
                        <div className="font-medium">
                          {application.credit_check.on_time_percentage.toFixed(1)}%
                        </div>
                      </div>
                      <div>
                        <div className="text-sm text-secondary">Max DPD (12mo)</div>
                        <div className="font-medium">
                          {application.credit_check.max_dpd_last_12_months} days
                        </div>
                      </div>
                    </div>
                    <div>
                      <div className="text-sm text-secondary">Inquiries (6mo)</div>
                      <div className="font-medium">
                        {application.credit_check.inquiries_last_6_months}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'notes' && (
        <div className="card">
          <div className="card-header flex items-center justify-between">
            <h3 className="card-title">Internal Notes</h3>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => setShowAddNoteModal(true)}
            >
              <Plus size={16} />
              Add Note
            </button>
          </div>
          <div className="card-body">
            {application.notes.length === 0 ? (
              <div className="empty-state">
                <FileText className="empty-state-icon" />
                <h3 className="empty-state-title">No notes yet</h3>
                <p className="empty-state-description">
                  Add internal notes to document your observations.
                </p>
              </div>
            ) : (
              <div className="timeline">
                {application.notes.map((note) => (
                  <div key={note.id} className="timeline-item">
                    <div className="timeline-dot" />
                    <div className="timeline-content">
                      <div className="timeline-description" style={{ marginTop: 0 }}>
                        {note.content}
                      </div>
                      <div className="timeline-time">
                        {new Date(note.created_at).toLocaleString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Approve Modal */}
      <Modal
        isOpen={showApproveModal}
        onClose={() => setShowApproveModal(false)}
        title="Approve Application"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setShowApproveModal(false)}>
              Cancel
            </button>
            <button className="btn btn-success" onClick={handleApprove} disabled={processing}>
              {processing ? 'Processing...' : 'Confirm Approval'}
            </button>
          </>
        }
      >
        <div className="form-group">
          <label className="form-label form-label-required">Approved Amount ($)</label>
          <input
            type="number"
            className="form-input"
            value={approvalForm.approved_amount}
            onChange={(e) =>
              setApprovalForm({ ...approvalForm, approved_amount: parseFloat(e.target.value) })
            }
          />
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label form-label-required">Interest Rate (%)</label>
            <input
              type="number"
              step="0.01"
              className="form-input"
              value={approvalForm.approved_rate}
              onChange={(e) =>
                setApprovalForm({ ...approvalForm, approved_rate: parseFloat(e.target.value) })
              }
            />
          </div>
          <div className="form-group">
            <label className="form-label form-label-required">Tenure (months)</label>
            <input
              type="number"
              className="form-input"
              value={approvalForm.approved_tenure_months}
              onChange={(e) =>
                setApprovalForm({ ...approvalForm, approved_tenure_months: parseInt(e.target.value) })
              }
            />
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Conditions (optional)</label>
          <textarea
            className="form-textarea"
            value={approvalForm.conditions}
            onChange={(e) => setApprovalForm({ ...approvalForm, conditions: e.target.value })}
            placeholder="Any conditions for the approval..."
          />
        </div>
      </Modal>

      {/* Reject Modal */}
      <Modal
        isOpen={showRejectModal}
        onClose={() => setShowRejectModal(false)}
        title="Reject Application"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setShowRejectModal(false)}>
              Cancel
            </button>
            <button className="btn btn-danger" onClick={handleReject} disabled={processing}>
              {processing ? 'Processing...' : 'Confirm Rejection'}
            </button>
          </>
        }
      >
        <div className="form-group">
          <label className="form-label form-label-required">Rejection Reason</label>
          <select
            className="form-select"
            value={rejectionForm.reason}
            onChange={(e) =>
              setRejectionForm({ ...rejectionForm, reason: e.target.value as RejectionReason })
            }
          >
            <option value="INSUFFICIENT_INCOME">Insufficient Income</option>
            <option value="POOR_CREDIT_HISTORY">Poor Credit History</option>
            <option value="INCOMPLETE_DOCUMENTS">Incomplete Documents</option>
            <option value="FAILED_KYC">Failed KYC</option>
            <option value="HIGH_DEBT_RATIO">High Debt Ratio</option>
            <option value="EMPLOYMENT_INSTABILITY">Employment Instability</option>
            <option value="OTHER">Other</option>
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Additional Comments</label>
          <textarea
            className="form-textarea"
            value={rejectionForm.additional_comments}
            onChange={(e) =>
              setRejectionForm({ ...rejectionForm, additional_comments: e.target.value })
            }
            placeholder="Provide additional context..."
          />
        </div>
      </Modal>

      {/* Escalate Modal */}
      <Modal
        isOpen={showEscalateModal}
        onClose={() => setShowEscalateModal(false)}
        title="Escalate Application"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setShowEscalateModal(false)}>
              Cancel
            </button>
            <button
              className="btn btn-primary"
              onClick={handleEscalate}
              disabled={processing || !escalationReason}
            >
              {processing ? 'Processing...' : 'Escalate'}
            </button>
          </>
        }
      >
        <div className="form-group">
          <label className="form-label form-label-required">Escalation Reason</label>
          <textarea
            className="form-textarea"
            value={escalationReason}
            onChange={(e) => setEscalationReason(e.target.value)}
            placeholder="Explain why this application needs escalation..."
          />
        </div>
      </Modal>

      {/* Request Docs Modal */}
      <Modal
        isOpen={showRequestDocsModal}
        onClose={() => setShowRequestDocsModal(false)}
        title="Request Documents"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setShowRequestDocsModal(false)}>
              Cancel
            </button>
            <button
              className="btn btn-primary"
              onClick={handleRequestDocs}
              disabled={processing || !docRequest.instructions || !docRequest.deadline}
            >
              {processing ? 'Sending...' : 'Send Request'}
            </button>
          </>
        }
      >
        <div className="form-group">
          <label className="form-label form-label-required">Document Category</label>
          <select
            className="form-select"
            value={docRequest.category}
            onChange={(e) =>
              setDocRequest({ ...docRequest, category: e.target.value as DocumentCategory })
            }
          >
            <option value="ID_PROOF">ID Proof</option>
            <option value="ADDRESS_PROOF">Address Proof</option>
            <option value="INCOME_PROOF">Income Proof</option>
            <option value="BANK_STATEMENTS">Bank Statements</option>
            <option value="OTHERS">Others</option>
          </select>
        </div>
        <div className="form-group">
          <label className="form-label form-label-required">Instructions</label>
          <textarea
            className="form-textarea"
            value={docRequest.instructions}
            onChange={(e) => setDocRequest({ ...docRequest, instructions: e.target.value })}
            placeholder="Describe what document is needed..."
          />
        </div>
        <div className="form-group">
          <label className="form-label form-label-required">Deadline</label>
          <input
            type="date"
            className="form-input"
            value={docRequest.deadline}
            onChange={(e) => setDocRequest({ ...docRequest, deadline: e.target.value })}
          />
        </div>
      </Modal>

      {/* Add Note Modal */}
      <Modal
        isOpen={showAddNoteModal}
        onClose={() => setShowAddNoteModal(false)}
        title="Add Internal Note"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setShowAddNoteModal(false)}>
              Cancel
            </button>
            <button
              className="btn btn-primary"
              onClick={handleAddNote}
              disabled={processing || !newNote}
            >
              {processing ? 'Saving...' : 'Add Note'}
            </button>
          </>
        }
      >
        <div className="form-group">
          <label className="form-label form-label-required">Note</label>
          <textarea
            className="form-textarea"
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            placeholder="Enter your note..."
            rows={4}
          />
        </div>
      </Modal>
    </Layout>
  );
}

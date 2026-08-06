import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  FileText,
  Download,
  Upload,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';
import { Layout, StatusBadge, LoadingOverlay, Alert, Modal } from '../components';
import { getApplication, getLoan, acceptLoan } from '../api-client';
import type { ApplicationDetail, Loan, LoanAcceptRequest } from '../types';

export function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [loading, setLoading] = useState(true);
  const [application, setApplication] = useState<ApplicationDetail | null>(null);
  const [loan, setLoan] = useState<Loan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showAcceptModal, setShowAcceptModal] = useState(false);
  const [acceptForm, setAcceptForm] = useState<LoanAcceptRequest>({
    bank_account_number: '',
    bank_ifsc: '',
    bank_account_holder: '',
    auto_debit_enabled: false,
  });
  const [accepting, setAccepting] = useState(false);

  useEffect(() => {
    async function loadData() {
      if (!id) return;
      try {
        const appData = await getApplication(id);
        setApplication(appData);

        if (appData.status === 'APPROVED' || appData.status === 'DISBURSED' || appData.status === 'ACTIVE') {
          try {
            const loanData = await getLoan(id);
            setLoan(loanData);
          } catch {
            // Loan might not exist yet
          }
        }
      } catch (err) {
        setError('Failed to load application details');
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [id]);

  const handleAcceptLoan = async () => {
    if (!id || !acceptForm.bank_account_number || !acceptForm.bank_ifsc || !acceptForm.bank_account_holder) {
      return;
    }
    setAccepting(true);
    try {
      const updatedLoan = await acceptLoan(id, acceptForm);
      setLoan(updatedLoan);
      setShowAcceptModal(false);
      // Reload application to get updated status
      const appData = await getApplication(id);
      setApplication(appData);
    } catch (err) {
      console.error('Failed to accept loan:', err);
    } finally {
      setAccepting(false);
    }
  };

  const currentUser = {
    name: 'John Doe',
    email: 'john.doe@email.com',
  };

  if (loading) {
    return (
      <Layout userType="customer" title="Application Details" currentUser={currentUser}>
        <LoadingOverlay />
      </Layout>
    );
  }

  if (error || !application) {
    return (
      <Layout userType="customer" title="Application Details" currentUser={currentUser}>
        <Alert type="error">{error || 'Application not found'}</Alert>
        <Link to="/applications" className="btn btn-secondary mt-4">
          <ArrowLeft size={16} />
          Back to Applications
        </Link>
      </Layout>
    );
  }

  return (
    <Layout
      userType="customer"
      title={`Application ${application.id.slice(0, 8).toUpperCase()}`}
      subtitle={`${application.loan_type} Loan Application`}
      currentUser={currentUser}
      headerActions={
        <Link to="/applications" className="btn btn-secondary">
          <ArrowLeft size={16} />
          Back
        </Link>
      }
    >
      {/* Status Banner */}
      {application.status === 'APPROVED' && !loan?.disbursed_at && (
        <Alert type="success" title="Congratulations! Your loan has been approved.">
          Review the terms below and accept the offer to proceed with disbursement.
        </Alert>
      )}

      {application.status === 'DOCS_REQUESTED' && (
        <Alert type="warning" title="Additional Documents Required">
          Please upload the requested documents to continue with your application.
        </Alert>
      )}

      {application.status === 'REJECTED' && (
        <Alert type="error" title="Application Rejected">
          Unfortunately, your loan application was not approved at this time.
        </Alert>
      )}

      <div className="flex gap-6" style={{ flexWrap: 'wrap' }}>
        {/* Main Content */}
        <div style={{ flex: '2', minWidth: '400px' }}>
          {/* Application Summary */}
          <div className="card mb-6">
            <div className="card-header">
              <h2 className="card-title">Application Summary</h2>
            </div>
            <div className="card-body">
              <div className="form-row mb-4">
                <div>
                  <div className="text-sm text-secondary">Loan Type</div>
                  <div className="font-semibold">{application.loan_type}</div>
                </div>
                <div>
                  <div className="text-sm text-secondary">Status</div>
                  <StatusBadge status={application.status} />
                </div>
              </div>
              <div className="form-row mb-4">
                <div>
                  <div className="text-sm text-secondary">Requested Amount</div>
                  <div className="font-semibold text-xl">
                    ${parseFloat(application.requested_amount).toLocaleString()}
                  </div>
                </div>
                <div>
                  <div className="text-sm text-secondary">Tenure</div>
                  <div className="font-semibold">
                    {application.requested_tenure_months} months
                  </div>
                </div>
              </div>
              <div className="form-row">
                <div>
                  <div className="text-sm text-secondary">Indicative Rate</div>
                  <div className="font-semibold">
                    {application.indicative_rate}% APR
                  </div>
                </div>
                <div>
                  <div className="text-sm text-secondary">Submitted</div>
                  <div className="font-semibold">
                    {application.submitted_at
                      ? new Date(application.submitted_at).toLocaleDateString()
                      : 'Not yet submitted'}
                  </div>
                </div>
              </div>
              {application.purpose && (
                <div className="mt-4">
                  <div className="text-sm text-secondary">Purpose</div>
                  <div>{application.purpose}</div>
                </div>
              )}
            </div>
          </div>

          {/* Loan Offer (if approved) */}
          {loan && (
            <div className="card mb-6">
              <div className="card-header">
                <h2 className="card-title">Loan Offer</h2>
              </div>
              <div className="card-body">
                <div className="calculator-result" style={{ margin: 0 }}>
                  <div className="calculator-emi">
                    <div className="calculator-emi-label">Monthly EMI</div>
                    <div className="calculator-emi-value">
                      ${parseFloat(loan.emi_amount).toLocaleString()}
                    </div>
                    <div className="calculator-emi-period">
                      for {loan.tenure_months} months
                    </div>
                  </div>
                  <div className="calculator-breakdown">
                    <div className="calculator-breakdown-item">
                      <div className="calculator-breakdown-value">
                        ${parseFloat(loan.principal_amount).toLocaleString()}
                      </div>
                      <div className="calculator-breakdown-label">Principal</div>
                    </div>
                    <div className="calculator-breakdown-item">
                      <div className="calculator-breakdown-value">
                        ${parseFloat(loan.total_interest).toLocaleString()}
                      </div>
                      <div className="calculator-breakdown-label">Total Interest</div>
                    </div>
                    <div className="calculator-breakdown-item">
                      <div className="calculator-breakdown-value">
                        {loan.interest_rate}%
                      </div>
                      <div className="calculator-breakdown-label">Interest Rate</div>
                    </div>
                  </div>
                </div>

                {!loan.disbursed_at && application.status === 'APPROVED' && (
                  <div className="mt-6 text-center">
                    <button
                      className="btn btn-primary btn-lg"
                      onClick={() => setShowAcceptModal(true)}
                    >
                      <CheckCircle size={20} />
                      Accept Loan Offer
                    </button>
                  </div>
                )}

                {loan.disbursed_at && (
                  <div className="mt-6">
                    <Alert type="success" title="Loan Disbursed">
                      Funds have been transferred to your account ending in{' '}
                      {loan.bank_account_number?.slice(-4)}.
                    </Alert>
                    <div className="form-row mt-4">
                      <div>
                        <div className="text-sm text-secondary">First EMI Date</div>
                        <div className="font-semibold">
                          {loan.first_emi_date
                            ? new Date(loan.first_emi_date).toLocaleDateString()
                            : 'TBD'}
                        </div>
                      </div>
                      <div>
                        <div className="text-sm text-secondary">Auto Debit</div>
                        <div className="font-semibold">
                          {loan.auto_debit_enabled ? 'Enabled' : 'Disabled'}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Documents */}
          <div className="card">
            <div className="card-header flex items-center justify-between">
              <h2 className="card-title">Documents</h2>
              {application.status === 'DRAFT' || application.status === 'DOCS_REQUESTED' ? (
                <button className="btn btn-secondary btn-sm">
                  <Upload size={16} />
                  Upload Document
                </button>
              ) : null}
            </div>
            <div className="card-body">
              {application.documents.length === 0 ? (
                <div className="text-center text-secondary p-6">
                  No documents uploaded yet.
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
                            {(doc.file_size / 1024).toFixed(1)} KB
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
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Document Requests */}
              {application.document_requests.filter((r) => !r.fulfilled).length > 0 && (
                <div className="mt-6">
                  <h4 className="font-semibold mb-3">Requested Documents</h4>
                  {application.document_requests
                    .filter((r) => !r.fulfilled)
                    .map((req) => (
                      <div
                        key={req.id}
                        className="alert alert-warning"
                        style={{ marginBottom: '8px' }}
                      >
                        <AlertCircle className="alert-icon" />
                        <div className="alert-content">
                          <div className="alert-title">
                            {req.category.replace('_', ' ')}
                          </div>
                          <div className="alert-description">
                            {req.instructions}
                            <br />
                            <span className="text-xs">
                              Due by: {new Date(req.deadline).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar - Timeline */}
        <div style={{ flex: '1', minWidth: '280px' }}>
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Application Timeline</h2>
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

          {/* Customer Info */}
          {application.customer && (
            <div className="card mt-6">
              <div className="card-header">
                <h2 className="card-title">Your Information</h2>
              </div>
              <div className="card-body">
                <div className="mb-3">
                  <div className="text-sm text-secondary">Name</div>
                  <div className="font-medium">
                    {application.customer.first_name} {application.customer.last_name}
                  </div>
                </div>
                <div className="mb-3">
                  <div className="text-sm text-secondary">Email</div>
                  <div className="font-medium">{application.customer.email}</div>
                </div>
                <div>
                  <div className="text-sm text-secondary">Phone</div>
                  <div className="font-medium">{application.customer.phone}</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Accept Loan Modal */}
      <Modal
        isOpen={showAcceptModal}
        onClose={() => setShowAcceptModal(false)}
        title="Accept Loan Offer"
        footer={
          <>
            <button
              className="btn btn-secondary"
              onClick={() => setShowAcceptModal(false)}
            >
              Cancel
            </button>
            <button
              className="btn btn-primary"
              onClick={handleAcceptLoan}
              disabled={accepting || !acceptForm.bank_account_number || !acceptForm.bank_ifsc || !acceptForm.bank_account_holder}
            >
              {accepting ? 'Processing...' : 'Confirm & Accept'}
            </button>
          </>
        }
      >
        <p className="text-secondary mb-4">
          Please provide your bank account details for loan disbursement.
        </p>
        <div className="form-group">
          <label className="form-label form-label-required">Account Holder Name</label>
          <input
            type="text"
            className="form-input"
            value={acceptForm.bank_account_holder}
            onChange={(e) =>
              setAcceptForm({ ...acceptForm, bank_account_holder: e.target.value })
            }
            placeholder="Enter account holder name"
          />
        </div>
        <div className="form-group">
          <label className="form-label form-label-required">Account Number</label>
          <input
            type="text"
            className="form-input"
            value={acceptForm.bank_account_number}
            onChange={(e) =>
              setAcceptForm({ ...acceptForm, bank_account_number: e.target.value })
            }
            placeholder="Enter account number"
          />
        </div>
        <div className="form-group">
          <label className="form-label form-label-required">Bank IFSC Code</label>
          <input
            type="text"
            className="form-input"
            value={acceptForm.bank_ifsc}
            onChange={(e) =>
              setAcceptForm({ ...acceptForm, bank_ifsc: e.target.value.toUpperCase() })
            }
            placeholder="Enter IFSC code"
          />
        </div>
        <div className="form-group">
          <label className="flex items-center gap-2" style={{ cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={acceptForm.auto_debit_enabled}
              onChange={(e) =>
                setAcceptForm({ ...acceptForm, auto_debit_enabled: e.target.checked })
              }
            />
            <span className="text-sm">Enable auto-debit for EMI payments</span>
          </label>
        </div>
      </Modal>
    </Layout>
  );
}

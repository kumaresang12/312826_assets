/**
 * Application Detail component with status tracking and actions
 */
import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle,
  XCircle,
  Shield,
  Send,
  UserCheck,
} from "lucide-react";
import Header from "./Header";
import {
  getApplicationById,
  submitApplication,
  initiateCreditCheck,
  runRiskAssessment,
  approveApplication,
  rejectApplication,
  getApprovalHistory,
  getApplicationNotes,
  addApplicationNote,
} from "../api-client";
import type {
  LoanApplication,
  ApprovalRecord,
  ApplicationNote,
} from "../types";

function formatCurrency(amount: number): string {
  if (amount >= 10000000) {
    return `₹${(amount / 10000000).toFixed(2)} Cr`;
  } else if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(2)} L`;
  }
  return `₹${amount.toLocaleString("en-IN")}`;
}

function getStatusBadgeClass(status: string): string {
  const statusMap: Record<string, string> = {
    DRAFT: "status-draft",
    SUBMITTED: "status-submitted",
    KYC_PENDING: "status-pending",
    KYC_VERIFIED: "status-approved",
    CREDIT_CHECK_PENDING: "status-pending",
    CREDIT_CHECK_COMPLETED: "status-approved",
    RISK_ASSESSMENT_PENDING: "status-pending",
    RISK_ASSESSED: "status-approved",
    APPROVAL_PENDING: "status-pending",
    APPROVED: "status-approved",
    REJECTED: "status-rejected",
    REFERRED: "status-pending",
    DISBURSED: "status-active",
  };
  return statusMap[status] || "badge-gray";
}

function getLoanTypeBadgeClass(type: string): string {
  const typeMap: Record<string, string> = {
    PERSONAL: "loan-personal",
    HOME: "loan-home",
    AUTO: "loan-auto",
    SME: "loan-sme",
  };
  return typeMap[type] || "badge-gray";
}

function getRiskBadgeClass(level: string | null): string {
  if (!level) return "badge-gray";
  const levelMap: Record<string, string> = {
    LOW: "risk-low",
    MEDIUM: "risk-medium",
    HIGH: "risk-high",
    VERY_HIGH: "risk-very-high",
  };
  return levelMap[level] || "badge-gray";
}

const statusStages = [
  "DRAFT",
  "SUBMITTED",
  "KYC_VERIFIED",
  "CREDIT_CHECK_COMPLETED",
  "RISK_ASSESSED",
  "APPROVED",
  "DISBURSED",
];

export default function ApplicationDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [application, setApplication] = useState<LoanApplication | null>(null);
  const [approvals, setApprovals] = useState<ApprovalRecord[]>([]);
  const [notes, setNotes] = useState<ApplicationNote[]>([]);
  const [newNote, setNewNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"details" | "timeline" | "notes">("details");

  useEffect(() => {
    if (id) {
      fetchData();
    }
  }, [id]);

  async function fetchData() {
    setLoading(true);
    try {
      const [appData, approvalsData, notesData] = await Promise.all([
        getApplicationById(id!),
        getApprovalHistory(id!).catch(() => []),
        getApplicationNotes(id!).catch(() => []),
      ]);
      setApplication(appData);
      setApprovals(approvalsData);
      setNotes(notesData);
    } catch (error) {
      console.error("Failed to fetch application:", error);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit() {
    if (!application) return;
    setActionLoading(true);
    try {
      const updated = await submitApplication(application.id);
      setApplication(updated);
    } catch (error) {
      console.error("Failed to submit:", error);
    } finally {
      setActionLoading(false);
    }
  }

  async function handleCreditCheck() {
    if (!application) return;
    setActionLoading(true);
    try {
      await initiateCreditCheck(application.id);
      await fetchData();
    } catch (error) {
      console.error("Failed to run credit check:", error);
    } finally {
      setActionLoading(false);
    }
  }

  async function handleRiskAssessment() {
    if (!application) return;
    setActionLoading(true);
    try {
      await runRiskAssessment(application.id);
      await fetchData();
    } catch (error) {
      console.error("Failed to run risk assessment:", error);
    } finally {
      setActionLoading(false);
    }
  }

  async function handleApprove() {
    if (!application) return;
    setActionLoading(true);
    try {
      await approveApplication(application.id, {
        action: "APPROVE",
        comments: "Approved based on risk assessment",
      });
      await fetchData();
    } catch (error) {
      console.error("Failed to approve:", error);
    } finally {
      setActionLoading(false);
    }
  }

  async function handleReject() {
    const reason = prompt("Enter rejection reason:");
    if (!reason || !application) return;
    setActionLoading(true);
    try {
      await rejectApplication(application.id, {
        action: "REJECT",
        comments: reason,
      });
      await fetchData();
    } catch (error) {
      console.error("Failed to reject:", error);
    } finally {
      setActionLoading(false);
    }
  }

  async function handleAddNote() {
    if (!newNote.trim() || !application) return;
    try {
      const note = await addApplicationNote(application.id, { content: newNote });
      setNotes([note, ...notes]);
      setNewNote("");
    } catch (error) {
      console.error("Failed to add note:", error);
    }
  }

  function getCurrentStageIndex(): number {
    if (!application) return 0;
    const status = application.status;
    if (status === "REJECTED") return -1;
    return statusStages.findIndex((s) => s === status || status.includes(s.split("_")[0]));
  }

  if (loading) {
    return (
      <>
        <Header title="Application Details" />
        <div className="page-content">
          <div className="card">
            <div className="card-body">
              <div className="loading-spinner" />
            </div>
          </div>
        </div>
      </>
    );
  }

  if (!application) {
    return (
      <>
        <Header title="Application Details" />
        <div className="page-content">
          <div className="card">
            <div className="card-body">
              <div className="empty-state">
                <div className="empty-state-title">Application not found</div>
                <Link to="/applications" className="btn btn-primary mt-4">
                  Back to Applications
                </Link>
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }

  const currentStage = getCurrentStageIndex();

  return (
    <>
      <Header
        title={`Application ${application.application_number}`}
        actions={
          <button onClick={() => navigate(-1)} className="btn btn-secondary">
            <ArrowLeft size={16} />
            Back
          </button>
        }
      />
      <div className="page-content">
        {/* Status Banner */}
        <div className="card mb-6">
          <div className="card-body">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <span className={`badge ${getStatusBadgeClass(application.status)}`} style={{ fontSize: "14px", padding: "6px 12px" }}>
                  {application.status.replace(/_/g, " ")}
                </span>
                <span className={`badge ${getLoanTypeBadgeClass(application.loan_type)}`}>
                  {application.loan_type}
                </span>
                {application.risk_level && (
                  <span className={`badge ${getRiskBadgeClass(application.risk_level)}`}>
                    Risk: {application.risk_level}
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                {application.status === "DRAFT" && (
                  <button
                    onClick={handleSubmit}
                    disabled={actionLoading}
                    className="btn btn-primary"
                  >
                    <Send size={16} />
                    Submit Application
                  </button>
                )}
                {(application.status === "KYC_VERIFIED" || application.status === "SUBMITTED") && (
                  <button
                    onClick={handleCreditCheck}
                    disabled={actionLoading}
                    className="btn btn-primary"
                  >
                    <UserCheck size={16} />
                    Run Credit Check
                  </button>
                )}
                {application.status === "CREDIT_CHECK_COMPLETED" && (
                  <button
                    onClick={handleRiskAssessment}
                    disabled={actionLoading}
                    className="btn btn-primary"
                  >
                    <Shield size={16} />
                    Run Risk Assessment
                  </button>
                )}
                {(application.status === "RISK_ASSESSED" || application.status === "APPROVAL_PENDING") && (
                  <>
                    <button
                      onClick={handleApprove}
                      disabled={actionLoading}
                      className="btn btn-success"
                    >
                      <CheckCircle size={16} />
                      Approve
                    </button>
                    <button
                      onClick={handleReject}
                      disabled={actionLoading}
                      className="btn btn-danger"
                    >
                      <XCircle size={16} />
                      Reject
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Progress Tracker */}
        <div className="card mb-6">
          <div className="card-body">
            <div className="flex justify-between items-center">
              {statusStages.map((stage, index) => {
                const isCompleted = currentStage >= index;
                const isCurrent = currentStage === index;
                const isRejected = application.status === "REJECTED";
                
                return (
                  <div key={stage} className="flex flex-col items-center flex-1">
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center"
                      style={{
                        background: isRejected
                          ? "var(--color-gray-200)"
                          : isCompleted
                          ? "var(--color-success-500)"
                          : isCurrent
                          ? "var(--color-primary-500)"
                          : "var(--color-gray-200)",
                        color: isCompleted || isCurrent ? "white" : "var(--color-gray-400)",
                      }}
                    >
                      {isCompleted ? <CheckCircle size={20} /> : index + 1}
                    </div>
                    <div className="text-xs mt-2 text-center text-gray-500">
                      {stage.replace(/_/g, " ")}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="tabs">
          <button
            className={`tab ${activeTab === "details" ? "active" : ""}`}
            onClick={() => setActiveTab("details")}
          >
            Details
          </button>
          <button
            className={`tab ${activeTab === "timeline" ? "active" : ""}`}
            onClick={() => setActiveTab("timeline")}
          >
            Timeline
          </button>
          <button
            className={`tab ${activeTab === "notes" ? "active" : ""}`}
            onClick={() => setActiveTab("notes")}
          >
            Notes ({notes.length})
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === "details" && (
          <div className="grid grid-cols-2 gap-6">
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Loan Details</h3>
              </div>
              <div className="card-body">
                <div className="detail-grid">
                  <div className="detail-item">
                    <div className="detail-label">Requested Amount</div>
                    <div className="detail-value">{formatCurrency(application.requested_amount)}</div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-label">Tenure</div>
                    <div className="detail-value">{application.tenure_months} months</div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-label">Interest Rate</div>
                    <div className="detail-value">{application.interest_rate || "-"}% p.a.</div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-label">EMI Amount</div>
                    <div className="detail-value">
                      {application.emi_amount ? formatCurrency(application.emi_amount) : "-"}
                    </div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-label">Processing Fee</div>
                    <div className="detail-value">
                      {application.processing_fee ? formatCurrency(application.processing_fee) : "-"}
                    </div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-label">Purpose</div>
                    <div className="detail-value">{application.purpose || "-"}</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Risk Assessment</h3>
              </div>
              <div className="card-body">
                <div className="detail-grid">
                  <div className="detail-item">
                    <div className="detail-label">Credit Score</div>
                    <div className="detail-value">{application.credit_score || "Not fetched"}</div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-label">Risk Score</div>
                    <div className="detail-value">{application.risk_score || "-"}</div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-label">Risk Level</div>
                    <div className="detail-value">
                      {application.risk_level ? (
                        <span className={`badge ${getRiskBadgeClass(application.risk_level)}`}>
                          {application.risk_level}
                        </span>
                      ) : (
                        "-"
                      )}
                    </div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-label">Approval Progress</div>
                    <div className="detail-value">
                      Level {application.current_approval_level} of {application.required_approval_levels}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Applicant Details</h3>
              </div>
              <div className="card-body">
                <div className="detail-grid">
                  <div className="detail-item">
                    <div className="detail-label">Employment Type</div>
                    <div className="detail-value">{application.employment_type || "-"}</div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-label">Monthly Income</div>
                    <div className="detail-value">
                      {application.monthly_income ? formatCurrency(application.monthly_income) : "-"}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Timestamps</h3>
              </div>
              <div className="card-body">
                <div className="detail-grid">
                  <div className="detail-item">
                    <div className="detail-label">Created</div>
                    <div className="detail-value">
                      {new Date(application.created_at).toLocaleString()}
                    </div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-label">Submitted</div>
                    <div className="detail-value">
                      {application.submitted_at
                        ? new Date(application.submitted_at).toLocaleString()
                        : "-"}
                    </div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-label">Approved</div>
                    <div className="detail-value">
                      {application.approved_at
                        ? new Date(application.approved_at).toLocaleString()
                        : "-"}
                    </div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-label">Disbursed</div>
                    <div className="detail-value">
                      {application.disbursed_at
                        ? new Date(application.disbursed_at).toLocaleString()
                        : "-"}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "timeline" && (
          <div className="card">
            <div className="card-body">
              {approvals.length > 0 ? (
                <div className="timeline">
                  {approvals.map((approval) => (
                    <div key={approval.id} className="timeline-item completed">
                      <div className="timeline-date">
                        {new Date(approval.created_at).toLocaleString()}
                      </div>
                      <div className="timeline-content">
                        <strong>{approval.approver_name}</strong> - {approval.action}
                        {approval.comments && (
                          <p className="text-gray-500 mt-1">{approval.comments}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <div className="empty-state-title">No approval history yet</div>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "notes" && (
          <div className="card">
            <div className="card-body">
              <div className="mb-4">
                <textarea
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  className="form-textarea w-full"
                  rows={3}
                  placeholder="Add a note..."
                />
                <button
                  onClick={handleAddNote}
                  disabled={!newNote.trim()}
                  className="btn btn-primary mt-2"
                >
                  Add Note
                </button>
              </div>
              {notes.length > 0 ? (
                <div className="timeline">
                  {notes.map((note) => (
                    <div key={note.id} className="timeline-item completed">
                      <div className="timeline-date">
                        {new Date(note.created_at).toLocaleString()} by {note.author_name}
                      </div>
                      <div className="timeline-content">{note.content}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <div className="empty-state-title">No notes yet</div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}

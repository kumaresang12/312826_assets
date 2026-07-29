/**
 * Customer Detail with KYC documents and application history
 */
import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft,
  User,
  FileText,
  CheckCircle,
  XCircle,
  Clock,
  Upload,
  Shield,
  CreditCard,
  MapPin,
  Briefcase,
  AlertCircle,
} from "lucide-react";
import Header from "./Header";
import {
  getCustomerById,
  getCustomerKYCStatus,
  getApplications,
} from "../api-client";
import type {
  Customer,
  KYCStatusResponse,
  LoanApplication,
  KYCStatus,
  KYCDocumentStatus,
} from "../types";

function getKYCBadgeClass(status: KYCStatus): string {
  const map: Record<KYCStatus, string> = {
    NOT_STARTED: "badge-gray",
    IN_PROGRESS: "badge-warning",
    VERIFIED: "badge-success",
    EXPIRED: "badge-error",
    REJECTED: "badge-error",
  };
  return map[status] || "badge-gray";
}

function getDocStatusBadgeClass(status: KYCDocumentStatus): string {
  const map: Record<KYCDocumentStatus, string> = {
    PENDING: "badge-gray",
    UNDER_REVIEW: "badge-warning",
    VERIFIED: "badge-success",
    REJECTED: "badge-error",
    RESUBMISSION_REQUIRED: "badge-error",
  };
  return map[status] || "badge-gray";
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
    DISBURSEMENT_PENDING: "status-pending",
    DISBURSED: "status-active",
    ACTIVE: "status-active",
    CLOSED: "status-closed",
  };
  return statusMap[status] || "badge-gray";
}

function formatCurrency(amount: number | null): string {
  if (!amount) return "-";
  if (amount >= 10000000) {
    return `₹${(amount / 10000000).toFixed(2)} Cr`;
  } else if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(2)} L`;
  }
  return `₹${amount.toLocaleString("en-IN")}`;
}

export default function CustomerDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [kycStatus, setKycStatus] = useState<KYCStatusResponse | null>(null);
  const [applications, setApplications] = useState<LoanApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"profile" | "kyc" | "applications">("profile");

  useEffect(() => {
    if (id) {
      fetchData();
    }
  }, [id]);

  async function fetchData() {
    setLoading(true);
    setError(null);
    try {
      const [cust, kyc, apps] = await Promise.all([
        getCustomerById(id!),
        getCustomerKYCStatus(id!).catch(() => null),
        getApplications({ customer_id: id, page_size: 50 }).catch(() => ({ items: [] })),
      ]);
      setCustomer(cust);
      setKycStatus(kyc);
      setApplications(apps.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load customer");
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <>
        <Header title="Customer Details" />
        <div className="page-content">
          <div className="card">
            <div className="card-body">
              <div className="skeleton" style={{ width: "200px", height: "24px" }} />
              <div className="skeleton mt-4" style={{ width: "100%", height: "150px" }} />
            </div>
          </div>
        </div>
      </>
    );
  }

  if (error || !customer) {
    return (
      <>
        <Header title="Customer Details" />
        <div className="page-content">
          <div className="alert alert-error">
            <AlertCircle className="alert-icon" />
            <div className="alert-content">{error || "Customer not found"}</div>
          </div>
          <button className="btn btn-secondary mt-4" onClick={() => navigate("/customers")}>
            <ArrowLeft size={16} />
            Back to Customers
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      <Header
        title={`Customer #${customer.id.slice(0, 8)}`}
        actions={
          <button className="btn btn-secondary" onClick={() => navigate("/customers")}>
            <ArrowLeft size={16} />
            Back to List
          </button>
        }
      />
      <div className="page-content">
        {/* Customer Summary Card */}
        <div className="card mb-6">
          <div className="card-body">
            <div className="flex items-center gap-6">
              <div
                className="flex items-center justify-center w-20 h-20 rounded-full"
                style={{ background: "var(--color-primary-100)" }}
              >
                <User size={36} style={{ color: "var(--color-primary-600)" }} />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h2 className="text-2xl font-bold">Customer #{customer.id.slice(0, 8)}</h2>
                  <span className={`badge ${getKYCBadgeClass(customer.kyc_status)}`}>
                    {customer.kyc_status === "VERIFIED" && <CheckCircle size={14} />}
                    {customer.kyc_status === "REJECTED" && <XCircle size={14} />}
                    {customer.kyc_status === "IN_PROGRESS" && <Clock size={14} />}
                    <span className="ml-1">KYC {customer.kyc_status.replace(/_/g, " ")}</span>
                  </span>
                </div>
                <div className="flex items-center gap-6 text-sm text-gray-600">
                  <div className="flex items-center gap-1">
                    <Briefcase size={14} />
                    {customer.employment_type?.replace(/_/g, " ") || "Not specified"}
                  </div>
                  {customer.employer_name && (
                    <div>at {customer.employer_name}</div>
                  )}
                  {customer.monthly_income && (
                    <div className="flex items-center gap-1">
                      <CreditCard size={14} />
                      {formatCurrency(customer.monthly_income)}/month
                    </div>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-6 text-center">
                <div>
                  <div className="text-3xl font-bold" style={{ color: "var(--color-primary-600)" }}>
                    {customer.credit_score || "-"}
                  </div>
                  <div className="text-sm text-gray-500">Credit Score</div>
                </div>
                <div>
                  <div className="text-3xl font-bold">{applications.length}</div>
                  <div className="text-sm text-gray-500">Applications</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="tabs">
          <button
            className={`tab ${activeTab === "profile" ? "active" : ""}`}
            onClick={() => setActiveTab("profile")}
          >
            <User size={16} className="mr-2" />
            Profile
          </button>
          <button
            className={`tab ${activeTab === "kyc" ? "active" : ""}`}
            onClick={() => setActiveTab("kyc")}
          >
            <Shield size={16} className="mr-2" />
            KYC Documents
          </button>
          <button
            className={`tab ${activeTab === "applications" ? "active" : ""}`}
            onClick={() => setActiveTab("applications")}
          >
            <FileText size={16} className="mr-2" />
            Applications ({applications.length})
          </button>
        </div>

        {/* Profile Tab */}
        {activeTab === "profile" && (
          <div className="grid grid-cols-2 gap-6">
            {/* Basic Information */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Basic Information</h3>
              </div>
              <div className="card-body">
                <div className="detail-grid">
                  <div className="detail-item">
                    <div className="detail-label">Customer ID</div>
                    <div className="detail-value">{customer.id}</div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-label">User ID</div>
                    <div className="detail-value">{customer.user_id}</div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-label">PAN Number</div>
                    <div className="detail-value">{customer.pan_number || "-"}</div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-label">Created</div>
                    <div className="detail-value">
                      {new Date(customer.created_at).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Employment Information */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Employment Information</h3>
              </div>
              <div className="card-body">
                <div className="detail-grid">
                  <div className="detail-item">
                    <div className="detail-label">Employment Type</div>
                    <div className="detail-value">
                      {customer.employment_type?.replace(/_/g, " ") || "-"}
                    </div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-label">Employer</div>
                    <div className="detail-value">{customer.employer_name || "-"}</div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-label">Monthly Income</div>
                    <div className="detail-value">{formatCurrency(customer.monthly_income)}</div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-label">Credit Score</div>
                    <div className="detail-value">{customer.credit_score || "-"}</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Permanent Address */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title flex items-center gap-2">
                  <MapPin size={18} />
                  Permanent Address
                </h3>
              </div>
              <div className="card-body">
                {customer.permanent_address ? (
                  <div>
                    <p>{customer.permanent_address.line1}</p>
                    {customer.permanent_address.line2 && (
                      <p>{customer.permanent_address.line2}</p>
                    )}
                    <p>
                      {customer.permanent_address.city}, {customer.permanent_address.state}{" "}
                      {customer.permanent_address.postal_code}
                    </p>
                    <p>{customer.permanent_address.country}</p>
                  </div>
                ) : (
                  <div className="text-gray-500">No address on file</div>
                )}
              </div>
            </div>

            {/* Current Address */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title flex items-center gap-2">
                  <MapPin size={18} />
                  Current Address
                </h3>
              </div>
              <div className="card-body">
                {customer.current_address ? (
                  <div>
                    <p>{customer.current_address.line1}</p>
                    {customer.current_address.line2 && (
                      <p>{customer.current_address.line2}</p>
                    )}
                    <p>
                      {customer.current_address.city}, {customer.current_address.state}{" "}
                      {customer.current_address.postal_code}
                    </p>
                    <p>{customer.current_address.country}</p>
                  </div>
                ) : (
                  <div className="text-gray-500">Same as permanent address</div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* KYC Tab */}
        {activeTab === "kyc" && (
          <div className="card">
            <div className="card-header">
              <div className="flex items-center justify-between w-full">
                <h3 className="card-title">KYC Documents</h3>
                <span className={`badge ${getKYCBadgeClass(customer.kyc_status)}`}>
                  {customer.kyc_status.replace(/_/g, " ")}
                </span>
              </div>
            </div>
            <div className="card-body">
              {customer.kyc_verified_at && (
                <div className="alert alert-success mb-6">
                  <CheckCircle className="alert-icon" />
                  <div className="alert-content">
                    <div className="alert-title">KYC Verified</div>
                    <div>
                      Verified on {new Date(customer.kyc_verified_at).toLocaleDateString()}
                      {customer.kyc_expiry_date && (
                        <span className="ml-2">
                          | Expires: {new Date(customer.kyc_expiry_date).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {kycStatus && kycStatus.documents.length > 0 ? (
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Document Type</th>
                        <th>Document Number</th>
                        <th>File Name</th>
                        <th>Uploaded</th>
                        <th>Status</th>
                        <th>Verified By</th>
                      </tr>
                    </thead>
                    <tbody>
                      {kycStatus.documents.map((doc) => (
                        <tr key={doc.id}>
                          <td className="font-semibold">
                            {doc.document_type.replace(/_/g, " ")}
                          </td>
                          <td>{doc.document_number || "-"}</td>
                          <td>{doc.file_name}</td>
                          <td className="text-gray-500">
                            {new Date(doc.created_at).toLocaleDateString()}
                          </td>
                          <td>
                            <span className={`badge ${getDocStatusBadgeClass(doc.status)}`}>
                              {doc.status.replace(/_/g, " ")}
                            </span>
                          </td>
                          <td>
                            {doc.verified_by ? (
                              <div>
                                <div className="text-sm">{doc.verified_by}</div>
                                {doc.verified_at && (
                                  <div className="text-xs text-gray-500">
                                    {new Date(doc.verified_at).toLocaleDateString()}
                                  </div>
                                )}
                              </div>
                            ) : (
                              "-"
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="empty-state">
                  <Upload className="empty-state-icon" />
                  <div className="empty-state-title">No documents uploaded</div>
                  <div className="empty-state-description">
                    The customer hasn't uploaded any KYC documents yet.
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Applications Tab */}
        {activeTab === "applications" && (
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Loan Applications</h3>
              <Link to="/applications/new" className="btn btn-primary btn-sm">
                New Application
              </Link>
            </div>
            {applications.length > 0 ? (
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Application #</th>
                      <th>Loan Type</th>
                      <th>Amount</th>
                      <th>Tenure</th>
                      <th>Status</th>
                      <th>Created</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {applications.map((app) => (
                      <tr key={app.id}>
                        <td className="font-semibold">{app.application_number}</td>
                        <td>
                          <span className={`badge ${getLoanTypeBadgeClass(app.loan_type)}`}>
                            {app.loan_type}
                          </span>
                        </td>
                        <td>{formatCurrency(app.requested_amount)}</td>
                        <td>{app.tenure_months} months</td>
                        <td>
                          <span className={`badge ${getStatusBadgeClass(app.status)}`}>
                            {app.status.replace(/_/g, " ")}
                          </span>
                        </td>
                        <td className="text-gray-500">
                          {new Date(app.created_at).toLocaleDateString()}
                        </td>
                        <td>
                          <Link
                            to={`/applications/${app.id}`}
                            className="btn btn-sm btn-ghost"
                          >
                            View
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="card-body">
                <div className="empty-state">
                  <FileText className="empty-state-icon" />
                  <div className="empty-state-title">No applications yet</div>
                  <div className="empty-state-description">
                    This customer hasn't submitted any loan applications.
                  </div>
                  <Link to="/applications/new" className="btn btn-primary">
                    Create Application
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}

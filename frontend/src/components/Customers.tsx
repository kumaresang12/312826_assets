/**
 * Customers List and Detail components
 */
import { useState, useEffect } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { Search, ChevronLeft, ChevronRight, Eye, ArrowLeft } from "lucide-react";
import Header from "./Header";
import { getCustomers, getCustomerById, getCustomerKYCStatus, getApplications } from "../api-client";
import type { Customer, KYCStatus, KYCDocument, LoanApplication } from "../types";

function getKYCStatusBadge(status: KYCStatus): { class: string; label: string } {
  const map: Record<KYCStatus, { class: string; label: string }> = {
    NOT_STARTED: { class: "badge-gray", label: "Not Started" },
    IN_PROGRESS: { class: "status-pending", label: "In Progress" },
    VERIFIED: { class: "status-approved", label: "Verified" },
    EXPIRED: { class: "status-rejected", label: "Expired" },
    REJECTED: { class: "status-rejected", label: "Rejected" },
  };
  return map[status] || { class: "badge-gray", label: status };
}

export function CustomersList() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [kycFilter, setKycFilter] = useState<KYCStatus | "">("");
  const pageSize = 10;

  useEffect(() => {
    fetchCustomers();
  }, [page, kycFilter, search]);

  async function fetchCustomers() {
    setLoading(true);
    try {
      const response = await getCustomers({
        page,
        page_size: pageSize,
        kyc_status: kycFilter || undefined,
        search: search || undefined,
      });
      setCustomers(response.items);
      setTotalPages(response.total_pages);
      setTotal(response.total);
    } catch (error) {
      console.error("Failed to fetch customers:", error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Header title="Customers" />
      <div className="page-content">
        <div className="card">
          <div className="card-body" style={{ borderBottom: "1px solid var(--color-gray-200)" }}>
            <div className="filters-bar">
              <div className="search-bar">
                <Search className="search-bar-icon" size={16} />
                <input
                  type="text"
                  placeholder="Search by name or PAN..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  className="form-input"
                />
              </div>
              <select
                value={kycFilter}
                onChange={(e) => {
                  setKycFilter(e.target.value as KYCStatus | "");
                  setPage(1);
                }}
                className="filter-select"
              >
                <option value="">All KYC Status</option>
                <option value="NOT_STARTED">Not Started</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="VERIFIED">Verified</option>
                <option value="EXPIRED">Expired</option>
                <option value="REJECTED">Rejected</option>
              </select>
            </div>
          </div>

          <div className="table-container">
            {loading ? (
              <div className="p-6 text-center"><div className="loading-spinner" /></div>
            ) : customers.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-title">No customers found</div>
              </div>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>PAN Number</th>
                    <th>Employment</th>
                    <th>Monthly Income</th>
                    <th>Credit Score</th>
                    <th>KYC Status</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((customer) => {
                    const kycBadge = getKYCStatusBadge(customer.kyc_status);
                    return (
                      <tr key={customer.id}>
                        <td className="font-semibold">{customer.pan_number || "-"}</td>
                        <td>{customer.employment_type || "-"}</td>
                        <td>
                          {customer.monthly_income
                            ? `₹${customer.monthly_income.toLocaleString("en-IN")}`
                            : "-"}
                        </td>
                        <td>{customer.credit_score || "-"}</td>
                        <td>
                          <span className={`badge ${kycBadge.class}`}>{kycBadge.label}</span>
                        </td>
                        <td className="text-gray-500">
                          {new Date(customer.created_at).toLocaleDateString()}
                        </td>
                        <td>
                          <Link to={`/customers/${customer.id}`} className="btn btn-sm btn-ghost">
                            <Eye size={16} />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {totalPages > 1 && (
            <div className="pagination">
              <div className="pagination-info">
                Showing {(page - 1) * pageSize + 1} to {Math.min(page * pageSize, total)} of {total}
              </div>
              <div className="pagination-buttons">
                <button className="pagination-btn" onClick={() => setPage(page - 1)} disabled={page === 1}>
                  <ChevronLeft size={16} />
                </button>
                <button className="pagination-btn" onClick={() => setPage(page + 1)} disabled={page === totalPages}>
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export function CustomerDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [kycDocs, setKycDocs] = useState<KYCDocument[]>([]);
  const [applications, setApplications] = useState<LoanApplication[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) fetchData();
  }, [id]);

  async function fetchData() {
    setLoading(true);
    try {
      const [customerData, kycData, appsData] = await Promise.all([
        getCustomerById(id!),
        getCustomerKYCStatus(id!).catch(() => ({ documents: [] })),
        getApplications({ customer_id: id!, page_size: 10 }).catch(() => ({ items: [] })),
      ]);
      setCustomer(customerData);
      setKycDocs(kycData.documents || []);
      setApplications(appsData.items || []);
    } catch (error) {
      console.error("Failed to fetch customer:", error);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <>
        <Header title="Customer Details" />
        <div className="page-content"><div className="card"><div className="card-body"><div className="loading-spinner" /></div></div></div>
      </>
    );
  }

  if (!customer) {
    return (
      <>
        <Header title="Customer Details" />
        <div className="page-content">
          <div className="card"><div className="card-body"><div className="empty-state"><div className="empty-state-title">Customer not found</div></div></div></div>
        </div>
      </>
    );
  }

  const kycBadge = getKYCStatusBadge(customer.kyc_status);

  return (
    <>
      <Header
        title="Customer Details"
        actions={
          <button onClick={() => navigate(-1)} className="btn btn-secondary">
            <ArrowLeft size={16} /> Back
          </button>
        }
      />
      <div className="page-content">
        <div className="grid grid-cols-2 gap-6">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Profile Information</h3>
              <span className={`badge ${kycBadge.class}`}>{kycBadge.label}</span>
            </div>
            <div className="card-body">
              <div className="detail-grid">
                <div className="detail-item">
                  <div className="detail-label">PAN Number</div>
                  <div className="detail-value">{customer.pan_number || "-"}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Employment Type</div>
                  <div className="detail-value">{customer.employment_type || "-"}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Employer</div>
                  <div className="detail-value">{customer.employer_name || "-"}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Monthly Income</div>
                  <div className="detail-value">
                    {customer.monthly_income ? `₹${customer.monthly_income.toLocaleString("en-IN")}` : "-"}
                  </div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Credit Score</div>
                  <div className="detail-value">{customer.credit_score || "Not fetched"}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">KYC Verified</div>
                  <div className="detail-value">
                    {customer.kyc_verified_at ? new Date(customer.kyc_verified_at).toLocaleDateString() : "-"}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">KYC Documents</h3>
            </div>
            <div className="card-body">
              {kycDocs.length > 0 ? (
                <div className="space-y-3">
                  {kycDocs.map((doc) => (
                    <div key={doc.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div>
                        <div className="font-medium">{doc.document_type}</div>
                        <div className="text-sm text-gray-500">{doc.file_name}</div>
                      </div>
                      <span className={`badge ${doc.status === "VERIFIED" ? "status-approved" : doc.status === "REJECTED" ? "status-rejected" : "status-pending"}`}>
                        {doc.status}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center text-gray-500 py-8">No documents uploaded</div>
              )}
            </div>
          </div>
        </div>

        <div className="card mt-6">
          <div className="card-header">
            <h3 className="card-title">Loan Applications</h3>
          </div>
          <div className="table-container">
            {applications.length > 0 ? (
              <table className="table">
                <thead>
                  <tr>
                    <th>Application #</th>
                    <th>Type</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {applications.map((app) => (
                    <tr key={app.id}>
                      <td>
                        <Link to={`/applications/${app.id}`} className="text-primary font-semibold">
                          {app.application_number}
                        </Link>
                      </td>
                      <td>{app.loan_type}</td>
                      <td>₹{app.requested_amount.toLocaleString("en-IN")}</td>
                      <td><span className={`badge ${app.status === "APPROVED" ? "status-approved" : app.status === "REJECTED" ? "status-rejected" : "status-pending"}`}>{app.status}</span></td>
                      <td className="text-gray-500">{new Date(app.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="empty-state"><div className="empty-state-title">No applications</div></div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

/**
 * Loan Applications Table with filtering, sorting, and pagination
 */
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  Filter,
  Plus,
  ChevronUp,
  ChevronDown,
  Eye,
  FileText,
  AlertCircle,
} from "lucide-react";
import Header from "./Header";
import { getApplications, getCustomers } from "../api-client";
import type {
  LoanApplication,
  ApplicationStatus,
  LoanType,
  Customer,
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
    DISBURSEMENT_PENDING: "status-pending",
    DISBURSED: "status-active",
    ACTIVE: "status-active",
    CLOSED: "status-closed",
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

type SortField = "application_number" | "created_at" | "requested_amount" | "status";
type SortDirection = "asc" | "desc";

const STATUS_OPTIONS: ApplicationStatus[] = [
  "DRAFT",
  "SUBMITTED",
  "KYC_PENDING",
  "KYC_VERIFIED",
  "CREDIT_CHECK_PENDING",
  "CREDIT_CHECK_COMPLETED",
  "RISK_ASSESSMENT_PENDING",
  "RISK_ASSESSED",
  "APPROVAL_PENDING",
  "APPROVED",
  "REJECTED",
  "REFERRED",
  "DISBURSEMENT_PENDING",
  "DISBURSED",
  "ACTIVE",
  "CLOSED",
];

const LOAN_TYPE_OPTIONS: LoanType[] = ["PERSONAL", "HOME", "AUTO", "SME"];

export default function ApplicationsTable() {
  const [applications, setApplications] = useState<LoanApplication[]>([]);
  const [customers, setCustomers] = useState<Map<string, Customer>>(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | "">("");
  const [typeFilter, setTypeFilter] = useState<LoanType | "">("");
  
  // Sorting
  const [sortField, setSortField] = useState<SortField>("created_at");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  
  // Pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 10;

  useEffect(() => {
    fetchApplications();
  }, [page, statusFilter, typeFilter]);

  async function fetchApplications() {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string | number | undefined> = {
        page,
        page_size: pageSize,
      };
      if (statusFilter) params.status = statusFilter;
      if (typeFilter) params.loan_type = typeFilter;
      if (searchQuery) params.search = searchQuery;

      const response = await getApplications(params as Parameters<typeof getApplications>[0]);
      setApplications(response.items);
      setTotalPages(response.total_pages);
      setTotal(response.total);

      // Fetch customer details for all applications
      const customersData = await getCustomers({ page_size: 100 });
      const customerMap = new Map<string, Customer>();
      customersData.items.forEach((c) => customerMap.set(c.id, c));
      setCustomers(customerMap);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch applications");
    } finally {
      setLoading(false);
    }
  }

  function handleSearch() {
    setPage(1);
    fetchApplications();
  }

  function handleSort(field: SortField) {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  }

  // Sort applications client-side
  const sortedApplications = [...applications].sort((a, b) => {
    let comparison = 0;
    switch (sortField) {
      case "application_number":
        comparison = a.application_number.localeCompare(b.application_number);
        break;
      case "created_at":
        comparison = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        break;
      case "requested_amount":
        comparison = a.requested_amount - b.requested_amount;
        break;
      case "status":
        comparison = a.status.localeCompare(b.status);
        break;
    }
    return sortDirection === "asc" ? comparison : -comparison;
  });

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return null;
    return sortDirection === "asc" ? (
      <ChevronUp size={14} />
    ) : (
      <ChevronDown size={14} />
    );
  };

  return (
    <>
      <Header
        title="Loan Applications"
        actions={
          <Link to="/applications/new" className="btn btn-primary">
            <Plus size={16} />
            New Application
          </Link>
        }
      />
      <div className="page-content">
        {/* Filters */}
        <div className="card mb-6">
          <div className="card-body">
            <div className="filters-bar">
              <div className="search-bar" style={{ flex: 1, maxWidth: "400px" }}>
                <Search className="search-bar-icon" size={16} />
                <input
                  type="text"
                  placeholder="Search by application number or customer..."
                  className="form-input"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                />
              </div>
              <select
                className="filter-select"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as ApplicationStatus | "");
                  setPage(1);
                }}
              >
                <option value="">All Statuses</option>
                {STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {status.replace(/_/g, " ")}
                  </option>
                ))}
              </select>
              <select
                className="filter-select"
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value as LoanType | "");
                  setPage(1);
                }}
              >
                <option value="">All Types</option>
                {LOAN_TYPE_OPTIONS.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
              <button className="btn btn-secondary" onClick={handleSearch}>
                <Filter size={16} />
                Apply
              </button>
            </div>
          </div>
        </div>

        {/* Error State */}
        {error && (
          <div className="alert alert-error mb-6">
            <AlertCircle className="alert-icon" />
            <div className="alert-content">{error}</div>
          </div>
        )}

        {/* Table */}
        <div className="card">
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th
                    className="sortable"
                    onClick={() => handleSort("application_number")}
                  >
                    <div className="flex items-center gap-2">
                      Application #
                      <SortIcon field="application_number" />
                    </div>
                  </th>
                  <th>Customer</th>
                  <th>Loan Type</th>
                  <th
                    className="sortable"
                    onClick={() => handleSort("requested_amount")}
                  >
                    <div className="flex items-center gap-2">
                      Amount
                      <SortIcon field="requested_amount" />
                    </div>
                  </th>
                  <th>Tenure</th>
                  <th>Risk Level</th>
                  <th
                    className="sortable"
                    onClick={() => handleSort("status")}
                  >
                    <div className="flex items-center gap-2">
                      Status
                      <SortIcon field="status" />
                    </div>
                  </th>
                  <th
                    className="sortable"
                    onClick={() => handleSort("created_at")}
                  >
                    <div className="flex items-center gap-2">
                      Created
                      <SortIcon field="created_at" />
                    </div>
                  </th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}>
                      {Array.from({ length: 9 }).map((_, j) => (
                        <td key={j}>
                          <div
                            className="skeleton"
                            style={{ width: "80%", height: "16px" }}
                          />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : sortedApplications.length === 0 ? (
                  <tr>
                    <td colSpan={9}>
                      <div className="empty-state">
                        <FileText className="empty-state-icon" />
                        <div className="empty-state-title">No applications found</div>
                        <div className="empty-state-description">
                          {statusFilter || typeFilter || searchQuery
                            ? "Try adjusting your filters"
                            : "Create your first loan application to get started"}
                        </div>
                        {!statusFilter && !typeFilter && !searchQuery && (
                          <Link to="/applications/new" className="btn btn-primary">
                            <Plus size={16} />
                            New Application
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  sortedApplications.map((app) => {
                    const customer = customers.get(app.customer_id);
                    return (
                      <tr key={app.id}>
                        <td className="font-semibold">{app.application_number}</td>
                        <td>
                          {customer ? (
                            <Link
                              to={`/customers/${customer.id}`}
                              className="text-primary"
                            >
                              Customer #{customer.id.slice(0, 8)}
                            </Link>
                          ) : (
                            <span className="text-gray-500">Unknown</span>
                          )}
                        </td>
                        <td>
                          <span className={`badge ${getLoanTypeBadgeClass(app.loan_type)}`}>
                            {app.loan_type}
                          </span>
                        </td>
                        <td className="font-semibold">
                          {formatCurrency(app.requested_amount)}
                        </td>
                        <td>{app.tenure_months} months</td>
                        <td>
                          {app.risk_level ? (
                            <span className={`badge ${getRiskBadgeClass(app.risk_level)}`}>
                              {app.risk_level.replace(/_/g, " ")}
                            </span>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </td>
                        <td>
                          <span className={`badge ${getStatusBadgeClass(app.status)}`}>
                            {app.status.replace(/_/g, " ")}
                          </span>
                        </td>
                        <td className="text-gray-500">
                          {new Date(app.created_at).toLocaleDateString()}
                        </td>
                        <td>
                          <div className="flex gap-2">
                            <Link
                              to={`/applications/${app.id}`}
                              className="btn btn-sm btn-ghost"
                              title="View Details"
                            >
                              <Eye size={14} />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {!loading && totalPages > 1 && (
            <div className="pagination">
              <div className="pagination-info">
                Showing {(page - 1) * pageSize + 1} to{" "}
                {Math.min(page * pageSize, total)} of {total} applications
              </div>
              <div className="pagination-buttons">
                <button
                  className="pagination-btn"
                  disabled={page === 1}
                  onClick={() => setPage(1)}
                >
                  First
                </button>
                <button
                  className="pagination-btn"
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                >
                  Previous
                </button>
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  const pageNum = Math.max(1, page - 2) + i;
                  if (pageNum > totalPages) return null;
                  return (
                    <button
                      key={pageNum}
                      className={`pagination-btn ${pageNum === page ? "active" : ""}`}
                      onClick={() => setPage(pageNum)}
                    >
                      {pageNum}
                    </button>
                  );
                })}
                <button
                  className="pagination-btn"
                  disabled={page === totalPages}
                  onClick={() => setPage(page + 1)}
                >
                  Next
                </button>
                <button
                  className="pagination-btn"
                  disabled={page === totalPages}
                  onClick={() => setPage(totalPages)}
                >
                  Last
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

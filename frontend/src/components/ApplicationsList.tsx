/**
 * Loan Applications List component
 */
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Plus, Search, ChevronLeft, ChevronRight, Eye, Filter } from "lucide-react";
import Header from "./Header";
import { getApplications } from "../api-client";
import type { LoanApplication, ApplicationStatus, LoanType } from "../types";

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

export default function ApplicationsList() {
  const [applications, setApplications] = useState<LoanApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | "">("");
  const [typeFilter, setTypeFilter] = useState<LoanType | "">("");
  const [sortField, setSortField] = useState<string>("created_at");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const pageSize = 10;

  useEffect(() => {
    fetchApplications();
  }, [page, statusFilter, typeFilter, search]);

  async function fetchApplications() {
    setLoading(true);
    try {
      const params: Record<string, string | number | undefined> = {
        page,
        page_size: pageSize,
      };
      if (statusFilter) params.status = statusFilter;
      if (typeFilter) params.loan_type = typeFilter;
      if (search) params.search = search;

      const response = await getApplications(params as Parameters<typeof getApplications>[0]);
      setApplications(response.items);
      setTotalPages(response.total_pages);
      setTotal(response.total);
    } catch (error) {
      console.error("Failed to fetch applications:", error);
    } finally {
      setLoading(false);
    }
  }

  function handleSort(field: string) {
    if (sortField === field) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDir("desc");
    }
  }

  const sortedApplications = [...applications].sort((a, b) => {
    const aVal = a[sortField as keyof LoanApplication];
    const bVal = b[sortField as keyof LoanApplication];
    if (aVal === null || aVal === undefined) return 1;
    if (bVal === null || bVal === undefined) return -1;
    if (typeof aVal === "string" && typeof bVal === "string") {
      return sortDir === "asc" ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
    }
    if (typeof aVal === "number" && typeof bVal === "number") {
      return sortDir === "asc" ? aVal - bVal : bVal - aVal;
    }
    return 0;
  });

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
        <div className="card">
          {/* Filters */}
          <div className="card-body" style={{ borderBottom: "1px solid var(--color-gray-200)" }}>
            <div className="filters-bar">
              <div className="search-bar">
                <Search className="search-bar-icon" size={16} />
                <input
                  type="text"
                  placeholder="Search by application number..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  className="form-input"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as ApplicationStatus | "");
                  setPage(1);
                }}
                className="filter-select"
              >
                <option value="">All Statuses</option>
                <option value="DRAFT">Draft</option>
                <option value="SUBMITTED">Submitted</option>
                <option value="KYC_PENDING">KYC Pending</option>
                <option value="CREDIT_CHECK_PENDING">Credit Check Pending</option>
                <option value="RISK_ASSESSED">Risk Assessed</option>
                <option value="APPROVAL_PENDING">Approval Pending</option>
                <option value="APPROVED">Approved</option>
                <option value="REJECTED">Rejected</option>
                <option value="DISBURSED">Disbursed</option>
              </select>
              <select
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value as LoanType | "");
                  setPage(1);
                }}
                className="filter-select"
              >
                <option value="">All Types</option>
                <option value="PERSONAL">Personal</option>
                <option value="HOME">Home</option>
                <option value="AUTO">Auto</option>
                <option value="SME">SME</option>
              </select>
              <button className="btn btn-secondary">
                <Filter size={16} />
                More Filters
              </button>
            </div>
          </div>

          {/* Table */}
          <div className="table-container">
            {loading ? (
              <div className="p-6 text-center">
                <div className="loading-spinner" />
              </div>
            ) : applications.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-title">No applications found</div>
                <div className="empty-state-description">
                  Try adjusting your filters or create a new application.
                </div>
                <Link to="/applications/new" className="btn btn-primary">
                  <Plus size={16} />
                  New Application
                </Link>
              </div>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th
                      className="sortable"
                      onClick={() => handleSort("application_number")}
                    >
                      Application # {sortField === "application_number" && (sortDir === "asc" ? "↑" : "↓")}
                    </th>
                    <th>Loan Type</th>
                    <th
                      className="sortable"
                      onClick={() => handleSort("requested_amount")}
                    >
                      Amount {sortField === "requested_amount" && (sortDir === "asc" ? "↑" : "↓")}
                    </th>
                    <th>Tenure</th>
                    <th>EMI</th>
                    <th>Risk</th>
                    <th>Status</th>
                    <th
                      className="sortable"
                      onClick={() => handleSort("created_at")}
                    >
                      Created {sortField === "created_at" && (sortDir === "asc" ? "↑" : "↓")}
                    </th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedApplications.map((app) => (
                    <tr key={app.id}>
                      <td>
                        <Link to={`/applications/${app.id}`} className="font-semibold text-primary">
                          {app.application_number}
                        </Link>
                      </td>
                      <td>
                        <span className={`badge ${getLoanTypeBadgeClass(app.loan_type)}`}>
                          {app.loan_type}
                        </span>
                      </td>
                      <td className="font-semibold">{formatCurrency(app.requested_amount)}</td>
                      <td>{app.tenure_months} months</td>
                      <td>{app.emi_amount ? formatCurrency(app.emi_amount) : "-"}</td>
                      <td>
                        {app.risk_level ? (
                          <span className={`badge ${getRiskBadgeClass(app.risk_level)}`}>
                            {app.risk_level}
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
                        <Link
                          to={`/applications/${app.id}`}
                          className="btn btn-sm btn-ghost"
                          title="View Details"
                        >
                          <Eye size={16} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="pagination">
              <div className="pagination-info">
                Showing {(page - 1) * pageSize + 1} to {Math.min(page * pageSize, total)} of {total} results
              </div>
              <div className="pagination-buttons">
                <button
                  className="pagination-btn"
                  onClick={() => setPage(page - 1)}
                  disabled={page === 1}
                >
                  <ChevronLeft size={16} />
                </button>
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  const pageNum = i + 1;
                  return (
                    <button
                      key={pageNum}
                      className={`pagination-btn ${page === pageNum ? "active" : ""}`}
                      onClick={() => setPage(pageNum)}
                    >
                      {pageNum}
                    </button>
                  );
                })}
                {totalPages > 5 && <span className="px-2">...</span>}
                <button
                  className="pagination-btn"
                  onClick={() => setPage(page + 1)}
                  disabled={page === totalPages}
                >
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

/**
 * Customer List with KYC status filtering
 */
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  Filter,
  User,
  Eye,
  CheckCircle,
  XCircle,
  Clock,
  AlertCircle,
} from "lucide-react";
import Header from "./Header";
import { getCustomers } from "../api-client";
import type { Customer, KYCStatus } from "../types";

const KYC_STATUS_OPTIONS: KYCStatus[] = [
  "NOT_STARTED",
  "IN_PROGRESS",
  "VERIFIED",
  "EXPIRED",
  "REJECTED",
];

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

function getKYCIcon(status: KYCStatus) {
  switch (status) {
    case "VERIFIED":
      return <CheckCircle size={14} />;
    case "REJECTED":
    case "EXPIRED":
      return <XCircle size={14} />;
    case "IN_PROGRESS":
      return <Clock size={14} />;
    default:
      return null;
  }
}

function formatCurrency(amount: number | null): string {
  if (!amount) return "-";
  return `₹${amount.toLocaleString("en-IN")}`;
}

export default function CustomerList() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [kycFilter, setKycFilter] = useState<KYCStatus | "">("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 10;

  useEffect(() => {
    fetchCustomers();
  }, [page, kycFilter]);

  async function fetchCustomers() {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string | number | undefined> = {
        page,
        page_size: pageSize,
      };
      if (kycFilter) params.kyc_status = kycFilter;
      if (searchQuery) params.search = searchQuery;

      const response = await getCustomers(params as Parameters<typeof getCustomers>[0]);
      setCustomers(response.items);
      setTotalPages(response.total_pages);
      setTotal(response.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch customers");
    } finally {
      setLoading(false);
    }
  }

  function handleSearch() {
    setPage(1);
    fetchCustomers();
  }

  return (
    <>
      <Header title="Customers" />
      <div className="page-content">
        {/* Filters */}
        <div className="card mb-6">
          <div className="card-body">
            <div className="filters-bar">
              <div className="search-bar" style={{ flex: 1, maxWidth: "400px" }}>
                <Search className="search-bar-icon" size={16} />
                <input
                  type="text"
                  placeholder="Search by customer ID or PAN..."
                  className="form-input"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                />
              </div>
              <select
                className="filter-select"
                value={kycFilter}
                onChange={(e) => {
                  setKycFilter(e.target.value as KYCStatus | "");
                  setPage(1);
                }}
              >
                <option value="">All KYC Status</option>
                {KYC_STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {status.replace(/_/g, " ")}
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

        {/* Error */}
        {error && (
          <div className="alert alert-error mb-6">
            <AlertCircle className="alert-icon" />
            <div className="alert-content">{error}</div>
          </div>
        )}

        {/* Customer Cards Grid */}
        {loading ? (
          <div className="grid grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="card">
                <div className="card-body">
                  <div className="skeleton mb-4" style={{ width: "60px", height: "60px", borderRadius: "50%" }} />
                  <div className="skeleton mb-2" style={{ width: "80%", height: "16px" }} />
                  <div className="skeleton" style={{ width: "60%", height: "14px" }} />
                </div>
              </div>
            ))}
          </div>
        ) : customers.length === 0 ? (
          <div className="card">
            <div className="card-body">
              <div className="empty-state">
                <User className="empty-state-icon" />
                <div className="empty-state-title">No customers found</div>
                <div className="empty-state-description">
                  {kycFilter || searchQuery
                    ? "Try adjusting your filters"
                    : "Customers will appear here once they register"}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-6">
              {customers.map((customer) => (
                <div key={customer.id} className="card">
                  <div className="card-body">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div
                          className="flex items-center justify-center w-12 h-12 rounded-full"
                          style={{ background: "var(--color-primary-100)" }}
                        >
                          <User size={24} style={{ color: "var(--color-primary-600)" }} />
                        </div>
                        <div>
                          <div className="font-semibold">#{customer.id.slice(0, 8)}</div>
                          <div className="text-sm text-gray-500">
                            {customer.employment_type?.replace(/_/g, " ") || "Not specified"}
                          </div>
                        </div>
                      </div>
                      <span className={`badge ${getKYCBadgeClass(customer.kyc_status)}`}>
                        {getKYCIcon(customer.kyc_status)}
                        <span className="ml-1">{customer.kyc_status.replace(/_/g, " ")}</span>
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div>
                        <div className="text-xs text-gray-500">Monthly Income</div>
                        <div className="font-semibold">{formatCurrency(customer.monthly_income)}</div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-500">Credit Score</div>
                        <div className="font-semibold">{customer.credit_score || "-"}</div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-500">PAN</div>
                        <div className="font-semibold">{customer.pan_number || "-"}</div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-500">Employer</div>
                        <div className="font-semibold truncate">{customer.employer_name || "-"}</div>
                      </div>
                    </div>

                    {customer.kyc_verified_at && (
                      <div className="text-xs text-gray-500 mb-4">
                        KYC Verified: {new Date(customer.kyc_verified_at).toLocaleDateString()}
                        {customer.kyc_expiry_date && (
                          <span className="ml-2">
                            (Expires: {new Date(customer.kyc_expiry_date).toLocaleDateString()})
                          </span>
                        )}
                      </div>
                    )}

                    <Link to={`/customers/${customer.id}`} className="btn btn-secondary w-full">
                      <Eye size={16} />
                      View Details
                    </Link>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="card mt-6">
                <div className="pagination">
                  <div className="pagination-info">
                    Showing {(page - 1) * pageSize + 1} to{" "}
                    {Math.min(page * pageSize, total)} of {total} customers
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
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}

/**
 * Active Loans with EMI schedule and payment history
 */
import { useState, useEffect } from "react";
import {
  Search,
  Filter,
  Eye,
  CreditCard,
  Calendar,
  AlertTriangle,
  CheckCircle,
  DollarSign,
  AlertCircle,
} from "lucide-react";
import Header from "./Header";
import { getLoans, getLoanSchedule, getLoanPayments } from "../api-client";
import type { Loan, LoanStatus, LoanType, EMIScheduleEntry, Payment } from "../types";

const LOAN_STATUS_OPTIONS: LoanStatus[] = ["ACTIVE", "OVERDUE", "CLOSED", "WRITTEN_OFF", "RESTRUCTURED"];
const LOAN_TYPE_OPTIONS: LoanType[] = ["PERSONAL", "HOME", "AUTO", "SME"];

function formatCurrency(amount: number): string {
  if (amount >= 10000000) {
    return `₹${(amount / 10000000).toFixed(2)} Cr`;
  } else if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(2)} L`;
  }
  return `₹${amount.toLocaleString("en-IN")}`;
}

function getLoanStatusBadgeClass(status: LoanStatus): string {
  const map: Record<LoanStatus, string> = {
    ACTIVE: "badge-success",
    OVERDUE: "badge-error",
    CLOSED: "badge-gray",
    WRITTEN_OFF: "badge-error",
    RESTRUCTURED: "badge-warning",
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

function getDPDBadgeClass(dpd: number): string {
  if (dpd === 0) return "badge-success";
  if (dpd <= 30) return "badge-warning";
  if (dpd <= 90) return "badge-error";
  return "badge-error";
}

export default function ActiveLoans() {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<LoanStatus | "">("");
  const [typeFilter, setTypeFilter] = useState<LoanType | "">("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 10;

  // Detail modal state
  const [selectedLoan, setSelectedLoan] = useState<Loan | null>(null);
  const [loanSchedule, setLoanSchedule] = useState<EMIScheduleEntry[]>([]);
  const [loanPayments, setLoanPayments] = useState<Payment[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [activeDetailTab, setActiveDetailTab] = useState<"schedule" | "payments">("schedule");

  useEffect(() => {
    fetchLoans();
  }, [page, statusFilter, typeFilter]);

  async function fetchLoans() {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string | number | undefined> = {
        page,
        page_size: pageSize,
      };
      if (statusFilter) params.status = statusFilter;
      if (typeFilter) params.loan_type = typeFilter;

      const response = await getLoans(params as Parameters<typeof getLoans>[0]);
      setLoans(response.items);
      setTotalPages(response.total_pages);
      setTotal(response.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch loans");
    } finally {
      setLoading(false);
    }
  }

  async function openLoanDetail(loan: Loan) {
    setSelectedLoan(loan);
    setDetailLoading(true);
    try {
      const [schedule, payments] = await Promise.all([
        getLoanSchedule(loan.id),
        getLoanPayments(loan.id),
      ]);
      setLoanSchedule(schedule);
      setLoanPayments(payments);
    } catch (err) {
      console.error("Failed to load loan details:", err);
    } finally {
      setDetailLoading(false);
    }
  }

  function closeLoanDetail() {
    setSelectedLoan(null);
    setLoanSchedule([]);
    setLoanPayments([]);
  }

  function handleSearch() {
    setPage(1);
    fetchLoans();
  }

  return (
    <>
      <Header title="Active Loans" />
      <div className="page-content">
        {/* Summary Stats */}
        <div className="stats-grid mb-6">
          <div className="stat-card">
            <div className="stat-card-header">
              <div className="stat-card-icon primary">
                <CreditCard size={20} />
              </div>
            </div>
            <div className="stat-card-label">Total Loans</div>
            <div className="stat-card-value">{total}</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-header">
              <div className="stat-card-icon success">
                <CheckCircle size={20} />
              </div>
            </div>
            <div className="stat-card-label">Active</div>
            <div className="stat-card-value">
              {loans.filter((l) => l.status === "ACTIVE").length}
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-card-header">
              <div className="stat-card-icon error">
                <AlertTriangle size={20} />
              </div>
            </div>
            <div className="stat-card-label">Overdue</div>
            <div className="stat-card-value">
              {loans.filter((l) => l.status === "OVERDUE" || l.dpd > 0).length}
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-card-header">
              <div className="stat-card-icon warning">
                <DollarSign size={20} />
              </div>
            </div>
            <div className="stat-card-label">Total Outstanding</div>
            <div className="stat-card-value">
              {formatCurrency(loans.reduce((sum, l) => sum + l.outstanding_principal, 0))}
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="card mb-6">
          <div className="card-body">
            <div className="filters-bar">
              <div className="search-bar" style={{ flex: 1, maxWidth: "400px" }}>
                <Search className="search-bar-icon" size={16} />
                <input
                  type="text"
                  placeholder="Search by loan number..."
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
                  setStatusFilter(e.target.value as LoanStatus | "");
                  setPage(1);
                }}
              >
                <option value="">All Statuses</option>
                {LOAN_STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {status}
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

        {/* Error */}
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
                  <th>Loan #</th>
                  <th>Type</th>
                  <th>Principal</th>
                  <th>EMI</th>
                  <th>Outstanding</th>
                  <th>Interest Rate</th>
                  <th>DPD</th>
                  <th>Status</th>
                  <th>Next EMI</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}>
                      {Array.from({ length: 10 }).map((_, j) => (
                        <td key={j}>
                          <div className="skeleton" style={{ width: "80%", height: "16px" }} />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : loans.length === 0 ? (
                  <tr>
                    <td colSpan={10}>
                      <div className="empty-state">
                        <CreditCard className="empty-state-icon" />
                        <div className="empty-state-title">No loans found</div>
                        <div className="empty-state-description">
                          {statusFilter || typeFilter
                            ? "Try adjusting your filters"
                            : "No active loans in the system"}
                        </div>
                      </div>
                    </td>
                  </tr>
                ) : (
                  loans.map((loan) => (
                    <tr key={loan.id}>
                      <td className="font-semibold">{loan.loan_number}</td>
                      <td>
                        <span className={`badge ${getLoanTypeBadgeClass(loan.loan_type)}`}>
                          {loan.loan_type}
                        </span>
                      </td>
                      <td>{formatCurrency(loan.principal_amount)}</td>
                      <td className="font-semibold">{formatCurrency(loan.emi_amount)}</td>
                      <td>{formatCurrency(loan.outstanding_principal)}</td>
                      <td>{loan.interest_rate}%</td>
                      <td>
                        <span className={`badge ${getDPDBadgeClass(loan.dpd)}`}>
                          {loan.dpd} days
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${getLoanStatusBadgeClass(loan.status)}`}>
                          {loan.status}
                        </span>
                      </td>
                      <td className="text-gray-500">
                        {loan.next_emi_date
                          ? new Date(loan.next_emi_date).toLocaleDateString()
                          : "-"}
                      </td>
                      <td>
                        <button
                          className="btn btn-sm btn-ghost"
                          onClick={() => openLoanDetail(loan)}
                          title="View Details"
                        >
                          <Eye size={14} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {!loading && totalPages > 1 && (
            <div className="pagination">
              <div className="pagination-info">
                Showing {(page - 1) * pageSize + 1} to {Math.min(page * pageSize, total)} of{" "}
                {total} loans
              </div>
              <div className="pagination-buttons">
                <button
                  className="pagination-btn"
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                >
                  Previous
                </button>
                <button
                  className="pagination-btn"
                  disabled={page === totalPages}
                  onClick={() => setPage(page + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Loan Detail Modal */}
        {selectedLoan && (
          <div className="modal-overlay" onClick={closeLoanDetail}>
            <div
              className="modal"
              style={{ maxWidth: "900px", width: "95%" }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-header">
                <h3 className="modal-title">Loan {selectedLoan.loan_number}</h3>
                <button className="modal-close" onClick={closeLoanDetail}>
                  ×
                </button>
              </div>
              <div className="modal-body">
                {/* Loan Summary */}
                <div className="grid grid-cols-4 gap-4 mb-6">
                  <div className="text-center p-4 rounded-lg" style={{ background: "var(--color-gray-50)" }}>
                    <div className="text-2xl font-bold">{formatCurrency(selectedLoan.principal_amount)}</div>
                    <div className="text-sm text-gray-500">Principal</div>
                  </div>
                  <div className="text-center p-4 rounded-lg" style={{ background: "var(--color-gray-50)" }}>
                    <div className="text-2xl font-bold">{formatCurrency(selectedLoan.emi_amount)}</div>
                    <div className="text-sm text-gray-500">EMI</div>
                  </div>
                  <div className="text-center p-4 rounded-lg" style={{ background: "var(--color-gray-50)" }}>
                    <div className="text-2xl font-bold">{formatCurrency(selectedLoan.outstanding_principal)}</div>
                    <div className="text-sm text-gray-500">Outstanding</div>
                  </div>
                  <div className="text-center p-4 rounded-lg" style={{ background: "var(--color-gray-50)" }}>
                    <div className="text-2xl font-bold">{selectedLoan.tenure_months}</div>
                    <div className="text-sm text-gray-500">Tenure (months)</div>
                  </div>
                </div>

                {/* Tabs */}
                <div className="tabs">
                  <button
                    className={`tab ${activeDetailTab === "schedule" ? "active" : ""}`}
                    onClick={() => setActiveDetailTab("schedule")}
                  >
                    <Calendar size={16} className="mr-2" />
                    EMI Schedule
                  </button>
                  <button
                    className={`tab ${activeDetailTab === "payments" ? "active" : ""}`}
                    onClick={() => setActiveDetailTab("payments")}
                  >
                    <DollarSign size={16} className="mr-2" />
                    Payment History
                  </button>
                </div>

                {detailLoading ? (
                  <div className="p-8 text-center">
                    <div className="loading-spinner" />
                  </div>
                ) : activeDetailTab === "schedule" ? (
                  <div className="table-container" style={{ maxHeight: "400px", overflowY: "auto" }}>
                    <table className="table">
                      <thead>
                        <tr>
                          <th>EMI #</th>
                          <th>Due Date</th>
                          <th>EMI Amount</th>
                          <th>Principal</th>
                          <th>Interest</th>
                          <th>Outstanding</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {loanSchedule.map((entry) => (
                          <tr key={entry.emi_number}>
                            <td className="font-semibold">{entry.emi_number}</td>
                            <td>{new Date(entry.due_date).toLocaleDateString()}</td>
                            <td>{formatCurrency(entry.emi_amount)}</td>
                            <td>{formatCurrency(entry.principal_component)}</td>
                            <td>{formatCurrency(entry.interest_component)}</td>
                            <td>{formatCurrency(entry.outstanding_principal)}</td>
                            <td>
                              <span
                                className={`badge ${
                                  entry.status === "PAID"
                                    ? "badge-success"
                                    : entry.status === "DUE"
                                    ? "badge-warning"
                                    : "badge-gray"
                                }`}
                              >
                                {entry.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="table-container" style={{ maxHeight: "400px", overflowY: "auto" }}>
                    {loanPayments.length > 0 ? (
                      <table className="table">
                        <thead>
                          <tr>
                            <th>Reference</th>
                            <th>Date</th>
                            <th>Amount</th>
                            <th>Method</th>
                            <th>EMI #</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {loanPayments.map((payment) => (
                            <tr key={payment.id}>
                              <td className="font-semibold">{payment.payment_reference}</td>
                              <td>
                                {payment.payment_date
                                  ? new Date(payment.payment_date).toLocaleDateString()
                                  : "-"}
                              </td>
                              <td>{formatCurrency(payment.amount)}</td>
                              <td>{payment.payment_method}</td>
                              <td>{payment.emi_number || "-"}</td>
                              <td>
                                <span
                                  className={`badge ${
                                    payment.status === "SUCCESS"
                                      ? "badge-success"
                                      : payment.status === "FAILED"
                                      ? "badge-error"
                                      : "badge-warning"
                                  }`}
                                >
                                  {payment.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    ) : (
                      <div className="empty-state">
                        <DollarSign className="empty-state-icon" />
                        <div className="empty-state-title">No payments yet</div>
                        <div className="empty-state-description">
                          Payment history will appear here once payments are made.
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

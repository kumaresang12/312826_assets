/**
 * Payment Management with reconciliation
 */
import { useState, useEffect } from "react";
import {
  Search,
  Filter,
  Plus,
  DollarSign,
  CheckCircle,
  XCircle,
  Clock,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import Header from "./Header";
import { getPayments, createPayment, reconcilePayments, getLoans } from "../api-client";
import type { Payment, PaymentStatus, PaymentMethod, Loan, PaymentCreate } from "../types";

const PAYMENT_STATUS_OPTIONS: PaymentStatus[] = [
  "INITIATED",
  "PROCESSING",
  "SUCCESS",
  "FAILED",
  "REVERSED",
];

const PAYMENT_METHOD_OPTIONS: PaymentMethod[] = [
  "NACH",
  "NEFT",
  "RTGS",
  "IMPS",
  "UPI",
  "CARD",
  "CASH",
  "CHEQUE",
];

function formatCurrency(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

function getPaymentStatusBadgeClass(status: PaymentStatus): string {
  const map: Record<PaymentStatus, string> = {
    INITIATED: "badge-gray",
    PROCESSING: "badge-warning",
    SUCCESS: "badge-success",
    FAILED: "badge-error",
    REVERSED: "badge-error",
  };
  return map[status] || "badge-gray";
}

function getPaymentStatusIcon(status: PaymentStatus) {
  switch (status) {
    case "SUCCESS":
      return <CheckCircle size={14} />;
    case "FAILED":
    case "REVERSED":
      return <XCircle size={14} />;
    case "PROCESSING":
    case "INITIATED":
      return <Clock size={14} />;
    default:
      return null;
  }
}

export default function PaymentManagement() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<PaymentStatus | "">("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 15;

  // New payment modal
  const [showNewPayment, setShowNewPayment] = useState(false);
  const [newPayment, setNewPayment] = useState<PaymentCreate>({
    loan_id: "",
    amount: 0,
    payment_method: "NEFT",
  });
  const [paymentLoading, setPaymentLoading] = useState(false);

  // Reconciliation
  const [reconciling, setReconciling] = useState(false);

  useEffect(() => {
    fetchData();
  }, [page, statusFilter]);

  async function fetchData() {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string | number | undefined> = {
        page,
        page_size: pageSize,
      };
      if (statusFilter) params.status = statusFilter;

      const [paymentsResponse, loansResponse] = await Promise.all([
        getPayments(params as Parameters<typeof getPayments>[0]),
        getLoans({ page_size: 100 }),
      ]);
      setPayments(paymentsResponse.items);
      setTotalPages(paymentsResponse.total_pages);
      setTotal(paymentsResponse.total);
      setLoans(loansResponse.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch payments");
    } finally {
      setLoading(false);
    }
  }

  async function handleCreatePayment() {
    if (!newPayment.loan_id || newPayment.amount <= 0) {
      setError("Please fill in all required fields");
      return;
    }

    setPaymentLoading(true);
    setError(null);
    try {
      await createPayment(newPayment);
      setShowNewPayment(false);
      setNewPayment({ loan_id: "", amount: 0, payment_method: "NEFT" });
      setSuccessMessage("Payment recorded successfully");
      fetchData();
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create payment");
    } finally {
      setPaymentLoading(false);
    }
  }

  async function handleReconcile() {
    setReconciling(true);
    setError(null);
    try {
      const result = await reconcilePayments();
      setSuccessMessage(
        `Reconciliation complete: ${result.matched} matched, ${result.unmatched} unmatched`
      );
      fetchData();
      setTimeout(() => setSuccessMessage(null), 5000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reconciliation failed");
    } finally {
      setReconciling(false);
    }
  }

  // Calculate summary stats
  const successPayments = payments.filter((p) => p.status === "SUCCESS");
  const pendingPayments = payments.filter((p) =>
    ["INITIATED", "PROCESSING"].includes(p.status)
  );
  const totalCollected = successPayments.reduce((sum, p) => sum + p.amount, 0);

  return (
    <>
      <Header
        title="Payment Management"
        actions={
          <div className="flex gap-2">
            <button
              className="btn btn-secondary"
              onClick={handleReconcile}
              disabled={reconciling}
            >
              {reconciling ? (
                <span className="loading-spinner" />
              ) : (
                <RefreshCw size={16} />
              )}
              Reconcile
            </button>
            <button className="btn btn-primary" onClick={() => setShowNewPayment(true)}>
              <Plus size={16} />
              Record Payment
            </button>
          </div>
        }
      />
      <div className="page-content">
        {/* Summary Stats */}
        <div className="stats-grid mb-6">
          <div className="stat-card">
            <div className="stat-card-header">
              <div className="stat-card-icon primary">
                <DollarSign size={20} />
              </div>
            </div>
            <div className="stat-card-label">Total Payments</div>
            <div className="stat-card-value">{total}</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-header">
              <div className="stat-card-icon success">
                <CheckCircle size={20} />
              </div>
            </div>
            <div className="stat-card-label">Successful</div>
            <div className="stat-card-value">{successPayments.length}</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-header">
              <div className="stat-card-icon warning">
                <Clock size={20} />
              </div>
            </div>
            <div className="stat-card-label">Pending</div>
            <div className="stat-card-value">{pendingPayments.length}</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-header">
              <div className="stat-card-icon success">
                <DollarSign size={20} />
              </div>
            </div>
            <div className="stat-card-label">Total Collected</div>
            <div className="stat-card-value">{formatCurrency(totalCollected)}</div>
          </div>
        </div>

        {/* Alerts */}
        {error && (
          <div className="alert alert-error mb-6">
            <AlertCircle className="alert-icon" />
            <div className="alert-content">{error}</div>
          </div>
        )}
        {successMessage && (
          <div className="alert alert-success mb-6">
            <CheckCircle className="alert-icon" />
            <div className="alert-content">{successMessage}</div>
          </div>
        )}

        {/* Filters */}
        <div className="card mb-6">
          <div className="card-body">
            <div className="filters-bar">
              <div className="search-bar" style={{ flex: 1, maxWidth: "400px" }}>
                <Search className="search-bar-icon" size={16} />
                <input
                  type="text"
                  placeholder="Search by payment reference..."
                  className="form-input"
                />
              </div>
              <select
                className="filter-select"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as PaymentStatus | "");
                  setPage(1);
                }}
              >
                <option value="">All Statuses</option>
                {PAYMENT_STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
              <button className="btn btn-secondary" onClick={() => fetchData()}>
                <Filter size={16} />
                Apply
              </button>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="card">
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Loan #</th>
                  <th>Amount</th>
                  <th>Method</th>
                  <th>EMI #</th>
                  <th>Principal</th>
                  <th>Interest</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th>Bank Ref</th>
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
                ) : payments.length === 0 ? (
                  <tr>
                    <td colSpan={10}>
                      <div className="empty-state">
                        <DollarSign className="empty-state-icon" />
                        <div className="empty-state-title">No payments found</div>
                        <div className="empty-state-description">
                          {statusFilter
                            ? "Try adjusting your filters"
                            : "Payments will appear here once recorded"}
                        </div>
                      </div>
                    </td>
                  </tr>
                ) : (
                  payments.map((payment) => {
                    const loan = loans.find((l) => l.id === payment.loan_id);
                    return (
                      <tr key={payment.id}>
                        <td className="font-semibold">{payment.payment_reference}</td>
                        <td>{loan?.loan_number || payment.loan_id.slice(0, 8)}</td>
                        <td className="font-semibold">{formatCurrency(payment.amount)}</td>
                        <td>
                          <span className="badge badge-gray">{payment.payment_method}</span>
                        </td>
                        <td>{payment.emi_number || "-"}</td>
                        <td>{formatCurrency(payment.principal_component)}</td>
                        <td>{formatCurrency(payment.interest_component)}</td>
                        <td>
                          <span
                            className={`badge ${getPaymentStatusBadgeClass(payment.status)}`}
                          >
                            {getPaymentStatusIcon(payment.status)}
                            <span className="ml-1">{payment.status}</span>
                          </span>
                        </td>
                        <td className="text-gray-500">
                          {payment.payment_date
                            ? new Date(payment.payment_date).toLocaleDateString()
                            : new Date(payment.created_at).toLocaleDateString()}
                        </td>
                        <td className="text-gray-500">{payment.bank_reference || "-"}</td>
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
                Showing {(page - 1) * pageSize + 1} to {Math.min(page * pageSize, total)} of{" "}
                {total} payments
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

        {/* New Payment Modal */}
        {showNewPayment && (
          <div className="modal-overlay" onClick={() => setShowNewPayment(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">Record Payment</h3>
                <button className="modal-close" onClick={() => setShowNewPayment(false)}>
                  ×
                </button>
              </div>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Loan *</label>
                  <select
                    className="form-select"
                    value={newPayment.loan_id}
                    onChange={(e) =>
                      setNewPayment({ ...newPayment, loan_id: e.target.value })
                    }
                  >
                    <option value="">Select a loan</option>
                    {loans.map((loan) => (
                      <option key={loan.id} value={loan.id}>
                        {loan.loan_number} - {formatCurrency(loan.emi_amount)} EMI
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Amount *</label>
                  <input
                    type="number"
                    className="form-input"
                    value={newPayment.amount}
                    onChange={(e) =>
                      setNewPayment({ ...newPayment, amount: parseFloat(e.target.value) || 0 })
                    }
                    min={0}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Payment Method *</label>
                  <select
                    className="form-select"
                    value={newPayment.payment_method}
                    onChange={(e) =>
                      setNewPayment({
                        ...newPayment,
                        payment_method: e.target.value as PaymentMethod,
                      })
                    }
                  >
                    {PAYMENT_METHOD_OPTIONS.map((method) => (
                      <option key={method} value={method}>
                        {method}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setShowNewPayment(false)}>
                  Cancel
                </button>
                <button
                  className="btn btn-primary"
                  onClick={handleCreatePayment}
                  disabled={paymentLoading}
                >
                  {paymentLoading ? (
                    <span className="loading-spinner" />
                  ) : (
                    <>
                      <CheckCircle size={16} />
                      Record Payment
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

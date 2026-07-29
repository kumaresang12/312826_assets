/**
 * Payments Management component
 */
import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import Header from "./Header";
import { getPayments, reconcilePayments } from "../api-client";
import type { Payment, PaymentStatus } from "../types";

function formatCurrency(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

function getStatusBadge(status: PaymentStatus): string {
  const map: Record<PaymentStatus, string> = {
    INITIATED: "badge-gray",
    PROCESSING: "status-pending",
    SUCCESS: "status-approved",
    FAILED: "status-rejected",
    REVERSED: "status-rejected",
  };
  return map[status] || "badge-gray";
}

export default function PaymentsList() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState<PaymentStatus | "">("");
  const [reconciling, setReconciling] = useState(false);
  const pageSize = 20;

  useEffect(() => {
    fetchPayments();
  }, [page, statusFilter]);

  async function fetchPayments() {
    setLoading(true);
    try {
      const response = await getPayments({
        page,
        page_size: pageSize,
        status: statusFilter || undefined,
      });
      setPayments(response.items);
      setTotalPages(response.total_pages);
      setTotal(response.total);
    } catch (error) {
      console.error("Failed to fetch payments:", error);
    } finally {
      setLoading(false);
    }
  }

  async function handleReconcile() {
    setReconciling(true);
    try {
      const result = await reconcilePayments();
      alert(`Reconciliation completed!\nMatched: ${result.matched}\nUnmatched: ${result.unmatched}`);
      await fetchPayments();
    } catch (error) {
      console.error("Failed to reconcile:", error);
    } finally {
      setReconciling(false);
    }
  }

  return (
    <>
      <Header
        title="Payment Management"
        actions={
          <button onClick={handleReconcile} disabled={reconciling} className="btn btn-primary">
            <RefreshCw size={16} className={reconciling ? "animate-spin" : ""} />
            {reconciling ? "Reconciling..." : "Run Reconciliation"}
          </button>
        }
      />
      <div className="page-content">
        <div className="card">
          <div className="card-body" style={{ borderBottom: "1px solid var(--color-gray-200)" }}>
            <div className="filters-bar">
              <select
                value={statusFilter}
                onChange={(e) => { setStatusFilter(e.target.value as PaymentStatus | ""); setPage(1); }}
                className="filter-select"
              >
                <option value="">All Status</option>
                <option value="SUCCESS">Success</option>
                <option value="FAILED">Failed</option>
                <option value="PROCESSING">Processing</option>
                <option value="REVERSED">Reversed</option>
              </select>
            </div>
          </div>

          <div className="table-container">
            {loading ? (
              <div className="p-6 text-center"><div className="loading-spinner" /></div>
            ) : payments.length === 0 ? (
              <div className="empty-state"><div className="empty-state-title">No payments found</div></div>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>Date</th>
                    <th>Amount</th>
                    <th>Method</th>
                    <th>Principal</th>
                    <th>Interest</th>
                    <th>Charges</th>
                    <th>Bank Ref</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((payment) => (
                    <tr key={payment.id}>
                      <td className="font-semibold">{payment.payment_reference}</td>
                      <td>{payment.payment_date ? new Date(payment.payment_date).toLocaleDateString() : "-"}</td>
                      <td className="font-semibold">{formatCurrency(payment.amount)}</td>
                      <td>{payment.payment_method}</td>
                      <td>{formatCurrency(payment.principal_component)}</td>
                      <td>{formatCurrency(payment.interest_component)}</td>
                      <td>{formatCurrency(payment.charges_component)}</td>
                      <td className="text-gray-500">{payment.bank_reference || "-"}</td>
                      <td>
                        <span className={`badge ${getStatusBadge(payment.status)}`}>{payment.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {totalPages > 1 && (
            <div className="pagination">
              <div className="pagination-info">Showing {(page - 1) * pageSize + 1} to {Math.min(page * pageSize, total)} of {total}</div>
              <div className="pagination-buttons">
                <button className="pagination-btn" onClick={() => setPage(page - 1)} disabled={page === 1}><ChevronLeft size={16} /></button>
                <button className="pagination-btn" onClick={() => setPage(page + 1)} disabled={page === totalPages}><ChevronRight size={16} /></button>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

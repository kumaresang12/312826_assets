/**
 * Pending Approvals component
 */
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { CheckCircle, XCircle, ArrowUpRight } from "lucide-react";
import Header from "./Header";
import { getPendingApprovals, approveApplication, rejectApplication } from "../api-client";
import type { PendingApproval } from "../types";

function formatCurrency(amount: number): string {
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(2)} Cr`;
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(2)} L`;
  return `₹${amount.toLocaleString("en-IN")}`;
}

function getLoanTypeBadge(type: string): string {
  const map: Record<string, string> = { PERSONAL: "loan-personal", HOME: "loan-home", AUTO: "loan-auto", SME: "loan-sme" };
  return map[type] || "badge-gray";
}

function getRiskBadge(level: string | null): string {
  if (!level) return "badge-gray";
  const map: Record<string, string> = { LOW: "risk-low", MEDIUM: "risk-medium", HIGH: "risk-high", VERY_HIGH: "risk-very-high" };
  return map[level] || "badge-gray";
}

export default function ApprovalsList() {
  const [approvals, setApprovals] = useState<PendingApproval[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    fetchApprovals();
  }, []);

  async function fetchApprovals() {
    setLoading(true);
    try {
      const data = await getPendingApprovals();
      setApprovals(data);
    } catch (error) {
      console.error("Failed to fetch approvals:", error);
    } finally {
      setLoading(false);
    }
  }

  async function handleApprove(appId: string) {
    setActionLoading(appId);
    try {
      await approveApplication(appId, { action: "APPROVE", comments: "Approved" });
      await fetchApprovals();
    } catch (error) {
      console.error("Failed to approve:", error);
    } finally {
      setActionLoading(null);
    }
  }

  async function handleReject(appId: string) {
    const reason = prompt("Enter rejection reason:");
    if (!reason) return;
    setActionLoading(appId);
    try {
      await rejectApplication(appId, { action: "REJECT", comments: reason });
      await fetchApprovals();
    } catch (error) {
      console.error("Failed to reject:", error);
    } finally {
      setActionLoading(null);
    }
  }

  return (
    <>
      <Header title="Pending Approvals" />
      <div className="page-content">
        <div className="card">
          <div className="table-container">
            {loading ? (
              <div className="p-6 text-center"><div className="loading-spinner" /></div>
            ) : approvals.length === 0 ? (
              <div className="empty-state">
                <CheckCircle size={48} className="empty-state-icon" style={{ color: "var(--color-success-500)" }} />
                <div className="empty-state-title">All caught up!</div>
                <div className="empty-state-description">No pending approvals at the moment.</div>
              </div>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>Application</th>
                    <th>Customer</th>
                    <th>Type</th>
                    <th>Amount</th>
                    <th>Risk</th>
                    <th>Pending Since</th>
                    <th>SLA</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {approvals.map((item) => (
                    <tr key={item.application.id}>
                      <td>
                        <Link to={`/applications/${item.application.id}`} className="font-semibold text-primary">
                          {item.application.application_number}
                        </Link>
                      </td>
                      <td>{item.customer_name}</td>
                      <td><span className={`badge ${getLoanTypeBadge(item.application.loan_type)}`}>{item.application.loan_type}</span></td>
                      <td className="font-semibold">{formatCurrency(item.application.requested_amount)}</td>
                      <td><span className={`badge ${getRiskBadge(item.application.risk_level)}`}>{item.application.risk_level || "-"}</span></td>
                      <td className="text-gray-500">{new Date(item.pending_since).toLocaleString()}</td>
                      <td>
                        <span className={item.sla_remaining_hours < 8 ? "text-error font-semibold" : "text-gray-600"}>
                          {item.sla_remaining_hours.toFixed(1)}h
                        </span>
                      </td>
                      <td>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleApprove(item.application.id)}
                            disabled={actionLoading === item.application.id}
                            className="btn btn-sm btn-success"
                          >
                            <CheckCircle size={14} />
                          </button>
                          <button
                            onClick={() => handleReject(item.application.id)}
                            disabled={actionLoading === item.application.id}
                            className="btn btn-sm btn-danger"
                          >
                            <XCircle size={14} />
                          </button>
                          <Link to={`/applications/${item.application.id}`} className="btn btn-sm btn-ghost">
                            <ArrowUpRight size={14} />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

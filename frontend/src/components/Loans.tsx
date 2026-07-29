/**
 * Active Loans List and Detail components
 */
import { useState, useEffect } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, Eye, ArrowLeft, Download, Calendar, DollarSign } from "lucide-react";
import Header from "./Header";
import { getLoans, getLoanById, getLoanSchedule, getLoanPayments } from "../api-client";
import type { Loan, LoanStatus, LoanType, EMIScheduleEntry, Payment } from "../types";

function formatCurrency(amount: number): string {
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(2)} Cr`;
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(2)} L`;
  return `₹${amount.toLocaleString("en-IN")}`;
}

function getStatusBadge(status: LoanStatus): string {
  const map: Record<LoanStatus, string> = {
    ACTIVE: "status-active",
    OVERDUE: "status-rejected",
    CLOSED: "status-closed",
    WRITTEN_OFF: "status-rejected",
    RESTRUCTURED: "status-pending",
  };
  return map[status] || "badge-gray";
}

function getLoanTypeBadge(type: string): string {
  const map: Record<string, string> = {
    PERSONAL: "loan-personal",
    HOME: "loan-home",
    AUTO: "loan-auto",
    SME: "loan-sme",
  };
  return map[type] || "badge-gray";
}

export function LoansList() {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState<LoanStatus | "">("");
  const [typeFilter, setTypeFilter] = useState<LoanType | "">("");
  const pageSize = 10;

  useEffect(() => {
    fetchLoans();
  }, [page, statusFilter, typeFilter]);

  async function fetchLoans() {
    setLoading(true);
    try {
      const response = await getLoans({
        page,
        page_size: pageSize,
        status: statusFilter || undefined,
        loan_type: typeFilter || undefined,
      });
      setLoans(response.items);
      setTotalPages(response.total_pages);
      setTotal(response.total);
    } catch (error) {
      console.error("Failed to fetch loans:", error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Header title="Active Loans" />
      <div className="page-content">
        <div className="card">
          <div className="card-body" style={{ borderBottom: "1px solid var(--color-gray-200)" }}>
            <div className="filters-bar">
              <select
                value={statusFilter}
                onChange={(e) => { setStatusFilter(e.target.value as LoanStatus | ""); setPage(1); }}
                className="filter-select"
              >
                <option value="">All Status</option>
                <option value="ACTIVE">Active</option>
                <option value="OVERDUE">Overdue</option>
                <option value="CLOSED">Closed</option>
              </select>
              <select
                value={typeFilter}
                onChange={(e) => { setTypeFilter(e.target.value as LoanType | ""); setPage(1); }}
                className="filter-select"
              >
                <option value="">All Types</option>
                <option value="PERSONAL">Personal</option>
                <option value="HOME">Home</option>
                <option value="AUTO">Auto</option>
                <option value="SME">SME</option>
              </select>
            </div>
          </div>

          <div className="table-container">
            {loading ? (
              <div className="p-6 text-center"><div className="loading-spinner" /></div>
            ) : loans.length === 0 ? (
              <div className="empty-state"><div className="empty-state-title">No loans found</div></div>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>Loan #</th>
                    <th>Type</th>
                    <th>Principal</th>
                    <th>EMI</th>
                    <th>Outstanding</th>
                    <th>Rate</th>
                    <th>DPD</th>
                    <th>Status</th>
                    <th>Next EMI</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loans.map((loan) => (
                    <tr key={loan.id}>
                      <td>
                        <Link to={`/loans/${loan.id}`} className="font-semibold text-primary">
                          {loan.loan_number}
                        </Link>
                      </td>
                      <td><span className={`badge ${getLoanTypeBadge(loan.loan_type)}`}>{loan.loan_type}</span></td>
                      <td>{formatCurrency(loan.principal_amount)}</td>
                      <td>{formatCurrency(loan.emi_amount)}</td>
                      <td className="font-semibold">{formatCurrency(loan.outstanding_principal)}</td>
                      <td>{loan.interest_rate}%</td>
                      <td className={loan.dpd > 0 ? "text-error font-semibold" : ""}>{loan.dpd}</td>
                      <td><span className={`badge ${getStatusBadge(loan.status)}`}>{loan.status}</span></td>
                      <td className="text-gray-500">{loan.next_emi_date ? new Date(loan.next_emi_date).toLocaleDateString() : "-"}</td>
                      <td>
                        <Link to={`/loans/${loan.id}`} className="btn btn-sm btn-ghost"><Eye size={16} /></Link>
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

export function LoanDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loan, setLoan] = useState<Loan | null>(null);
  const [schedule, setSchedule] = useState<EMIScheduleEntry[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"schedule" | "payments">("schedule");

  useEffect(() => {
    if (id) fetchData();
  }, [id]);

  async function fetchData() {
    setLoading(true);
    try {
      const [loanData, scheduleData, paymentsData] = await Promise.all([
        getLoanById(id!),
        getLoanSchedule(id!).catch(() => []),
        getLoanPayments(id!).catch(() => []),
      ]);
      setLoan(loanData);
      setSchedule(scheduleData);
      setPayments(paymentsData);
    } catch (error) {
      console.error("Failed to fetch loan:", error);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <>
        <Header title="Loan Details" />
        <div className="page-content"><div className="card"><div className="card-body"><div className="loading-spinner" /></div></div></div>
      </>
    );
  }

  if (!loan) {
    return (
      <>
        <Header title="Loan Details" />
        <div className="page-content"><div className="card"><div className="card-body"><div className="empty-state"><div className="empty-state-title">Loan not found</div></div></div></div></div>
      </>
    );
  }

  const paidCount = schedule.filter(e => e.status === "PAID").length;
  const progress = (paidCount / schedule.length) * 100;

  return (
    <>
      <Header
        title={`Loan ${loan.loan_number}`}
        actions={
          <div className="flex gap-2">
            <button className="btn btn-secondary"><Download size={16} /> Statement</button>
            <button onClick={() => navigate(-1)} className="btn btn-secondary"><ArrowLeft size={16} /> Back</button>
          </div>
        }
      />
      <div className="page-content">
        {/* Summary Cards */}
        <div className="stats-grid mb-6">
          <div className="stat-card">
            <div className="stat-card-label">Principal Amount</div>
            <div className="stat-card-value">{formatCurrency(loan.principal_amount)}</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-label">Monthly EMI</div>
            <div className="stat-card-value text-primary">{formatCurrency(loan.emi_amount)}</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-label">Outstanding</div>
            <div className="stat-card-value">{formatCurrency(loan.outstanding_principal)}</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-label">Total Interest</div>
            <div className="stat-card-value">{formatCurrency(loan.total_interest)}</div>
          </div>
        </div>

        {/* Progress */}
        <div className="card mb-6">
          <div className="card-body">
            <div className="flex justify-between mb-2">
              <span className="text-sm text-gray-600">Repayment Progress</span>
              <span className="text-sm font-semibold">{paidCount} of {schedule.length} EMIs paid</span>
            </div>
            <div className="progress-bar">
              <div className="progress-bar-fill success" style={{ width: `${progress}%` }} />
            </div>
          </div>
        </div>

        {/* Loan Details */}
        <div className="grid grid-cols-2 gap-6 mb-6">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Loan Details</h3>
              <span className={`badge ${getStatusBadge(loan.status)}`}>{loan.status}</span>
            </div>
            <div className="card-body">
              <div className="detail-grid">
                <div className="detail-item"><div className="detail-label">Loan Type</div><div className="detail-value">{loan.loan_type}</div></div>
                <div className="detail-item"><div className="detail-label">Interest Rate</div><div className="detail-value">{loan.interest_rate}% p.a.</div></div>
                <div className="detail-item"><div className="detail-label">Tenure</div><div className="detail-value">{loan.tenure_months} months</div></div>
                <div className="detail-item"><div className="detail-label">DPD</div><div className="detail-value" style={{ color: loan.dpd > 0 ? "var(--color-error-600)" : "inherit" }}>{loan.dpd} days</div></div>
                <div className="detail-item"><div className="detail-label">Disbursement Date</div><div className="detail-value">{new Date(loan.disbursement_date).toLocaleDateString()}</div></div>
                <div className="detail-item"><div className="detail-label">Next EMI Date</div><div className="detail-value">{loan.next_emi_date ? new Date(loan.next_emi_date).toLocaleDateString() : "-"}</div></div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header"><h3 className="card-title">Payment Summary</h3></div>
            <div className="card-body">
              <div className="detail-grid">
                <div className="detail-item"><div className="detail-label">Total Payable</div><div className="detail-value">{formatCurrency(loan.total_payable)}</div></div>
                <div className="detail-item"><div className="detail-label">Total Paid</div><div className="detail-value">{formatCurrency(loan.total_payable - loan.outstanding_principal - loan.outstanding_interest)}</div></div>
                <div className="detail-item"><div className="detail-label">Outstanding Principal</div><div className="detail-value">{formatCurrency(loan.outstanding_principal)}</div></div>
                <div className="detail-item"><div className="detail-label">Outstanding Interest</div><div className="detail-value">{formatCurrency(loan.outstanding_interest)}</div></div>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="tabs">
          <button className={`tab ${activeTab === "schedule" ? "active" : ""}`} onClick={() => setActiveTab("schedule")}>
            <Calendar size={16} style={{ display: "inline", marginRight: "8px" }} />
            EMI Schedule ({schedule.length})
          </button>
          <button className={`tab ${activeTab === "payments" ? "active" : ""}`} onClick={() => setActiveTab("payments")}>
            <DollarSign size={16} style={{ display: "inline", marginRight: "8px" }} />
            Payment History ({payments.length})
          </button>
        </div>

        {/* Tab Content */}
        <div className="card">
          {activeTab === "schedule" && (
            <div className="table-container">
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
                  {schedule.map((entry) => (
                    <tr key={entry.emi_number}>
                      <td className="font-semibold">{entry.emi_number}</td>
                      <td>{new Date(entry.due_date).toLocaleDateString()}</td>
                      <td>{formatCurrency(entry.emi_amount)}</td>
                      <td>{formatCurrency(entry.principal_component)}</td>
                      <td>{formatCurrency(entry.interest_component)}</td>
                      <td>{formatCurrency(entry.outstanding_principal)}</td>
                      <td>
                        <span className={`badge ${entry.status === "PAID" ? "status-approved" : entry.status === "OVERDUE" ? "status-rejected" : "badge-gray"}`}>
                          {entry.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === "payments" && (
            <div className="table-container">
              {payments.length > 0 ? (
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
                    {payments.map((payment) => (
                      <tr key={payment.id}>
                        <td className="font-semibold">{payment.payment_reference}</td>
                        <td>{payment.payment_date ? new Date(payment.payment_date).toLocaleDateString() : "-"}</td>
                        <td>{formatCurrency(payment.amount)}</td>
                        <td>{payment.payment_method}</td>
                        <td>{payment.emi_number || "-"}</td>
                        <td>
                          <span className={`badge ${payment.status === "SUCCESS" ? "status-approved" : payment.status === "FAILED" ? "status-rejected" : "status-pending"}`}>
                            {payment.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="empty-state"><div className="empty-state-title">No payments yet</div></div>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

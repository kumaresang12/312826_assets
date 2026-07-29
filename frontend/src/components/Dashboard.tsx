/**
 * Dashboard page with metrics and charts
 */
import { useState, useEffect } from "react";
import {
  FileText,
  Clock,
  CheckCircle,
  XCircle,
  DollarSign,
  TrendingUp,
  AlertTriangle,
  CreditCard,
} from "lucide-react";
import Header from "./Header";
import { getDashboardMetrics, getApplications } from "../api-client";
import type { DashboardMetrics, LoanApplication } from "../types";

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

export default function Dashboard() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [recentApplications, setRecentApplications] = useState<LoanApplication[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const [metricsData, appsData] = await Promise.all([
          getDashboardMetrics(),
          getApplications({ page_size: 5 }),
        ]);
        setMetrics(metricsData);
        setRecentApplications(appsData.items);
      } catch (error) {
        console.error("Failed to fetch dashboard data:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  if (loading) {
    return (
      <>
        <Header title="Dashboard" />
        <div className="page-content">
          <div className="stats-grid">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="stat-card">
                <div className="skeleton" style={{ width: "40px", height: "40px" }} />
                <div className="skeleton mt-4" style={{ width: "60%", height: "12px" }} />
                <div className="skeleton mt-2" style={{ width: "40%", height: "24px" }} />
              </div>
            ))}
          </div>
        </div>
      </>
    );
  }

  const stats = [
    {
      label: "Total Applications",
      value: metrics?.total_applications || 0,
      icon: <FileText size={20} />,
      iconClass: "primary",
    },
    {
      label: "Pending Review",
      value: metrics?.pending_applications || 0,
      icon: <Clock size={20} />,
      iconClass: "warning",
    },
    {
      label: "Approved Today",
      value: metrics?.approved_today || 0,
      icon: <CheckCircle size={20} />,
      iconClass: "success",
    },
    {
      label: "Rejected Today",
      value: metrics?.rejected_today || 0,
      icon: <XCircle size={20} />,
      iconClass: "error",
    },
    {
      label: "Total Disbursed",
      value: formatCurrency(metrics?.total_disbursed_amount || 0),
      icon: <DollarSign size={20} />,
      iconClass: "primary",
    },
    {
      label: "Outstanding",
      value: formatCurrency(metrics?.total_outstanding || 0),
      icon: <TrendingUp size={20} />,
      iconClass: "success",
    },
    {
      label: "NPA Accounts",
      value: metrics?.npa_count || 0,
      icon: <AlertTriangle size={20} />,
      iconClass: "error",
    },
    {
      label: "Collection Today",
      value: formatCurrency(metrics?.collection_today || 0),
      icon: <CreditCard size={20} />,
      iconClass: "success",
    },
  ];

  return (
    <>
      <Header title="Dashboard" />
      <div className="page-content">
        {/* Stats Grid */}
        <div className="stats-grid">
          {stats.map((stat, index) => (
            <div key={index} className="stat-card">
              <div className="stat-card-header">
                <div className={`stat-card-icon ${stat.iconClass}`}>
                  {stat.icon}
                </div>
              </div>
              <div className="stat-card-label">{stat.label}</div>
              <div className="stat-card-value">{stat.value}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-6">
          {/* Applications by Status */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Applications by Status</h3>
            </div>
            <div className="card-body">
              <div className="bar-chart">
                {Object.entries(metrics?.applications_by_status || {}).slice(0, 6).map(([status, count]) => {
                  const maxCount = Math.max(...Object.values(metrics?.applications_by_status || { default: 1 }));
                  const height = (count / maxCount) * 150;
                  return (
                    <div key={status} className="bar-chart-item">
                      <div
                        className="bar-chart-bar"
                        style={{ height: `${Math.max(height, 10)}px` }}
                      />
                      <span className="bar-chart-label">
                        {status.split("_")[0]}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Applications by Type */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Applications by Type</h3>
            </div>
            <div className="card-body">
              {Object.entries(metrics?.applications_by_type || {}).map(([type, count]) => (
                <div key={type} className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <span className={`badge ${getLoanTypeBadgeClass(type)}`}>{type}</span>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="progress-bar" style={{ width: "150px" }}>
                      <div
                        className="progress-bar-fill"
                        style={{
                          width: `${(count / (metrics?.total_applications || 1)) * 100}%`,
                        }}
                      />
                    </div>
                    <span className="text-sm font-semibold">{count}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Risk Distribution */}
        <div className="card mt-6">
          <div className="card-header">
            <h3 className="card-title">Risk Distribution</h3>
          </div>
          <div className="card-body">
            <div className="grid grid-cols-4 gap-4">
              {["LOW", "MEDIUM", "HIGH", "VERY_HIGH"].map((level) => {
                const count = metrics?.risk_distribution?.[level] || 0;
                const colors: Record<string, string> = {
                  LOW: "var(--color-success-500)",
                  MEDIUM: "var(--color-warning-500)",
                  HIGH: "#d97706",
                  VERY_HIGH: "var(--color-error-500)",
                };
                return (
                  <div key={level} className="text-center p-4">
                    <div
                      className="text-3xl font-bold mb-2"
                      style={{ color: colors[level] }}
                    >
                      {count}
                    </div>
                    <div className="text-sm text-gray-500">{level.replace("_", " ")}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Recent Applications */}
        <div className="card mt-6">
          <div className="card-header">
            <h3 className="card-title">Recent Applications</h3>
          </div>
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Application #</th>
                  <th>Loan Type</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {recentApplications.map((app) => (
                  <tr key={app.id}>
                    <td className="font-semibold">{app.application_number}</td>
                    <td>
                      <span className={`badge ${getLoanTypeBadgeClass(app.loan_type)}`}>
                        {app.loan_type}
                      </span>
                    </td>
                    <td>{formatCurrency(app.requested_amount)}</td>
                    <td>
                      <span className={`badge ${getStatusBadgeClass(app.status)}`}>
                        {app.status.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="text-gray-500">
                      {new Date(app.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}

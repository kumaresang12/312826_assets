/**
 * Reports page with various analytics
 */
import { useState, useEffect } from "react";
import { BarChart3, TrendingUp, AlertTriangle, DollarSign, FileText } from "lucide-react";
import Header from "./Header";
import {
  getCollectionReport,
  getNPAReport,
  getDisbursementReport,
  getDashboardMetrics,
} from "../api-client";
import type { CollectionReport, NPAReport, DashboardMetrics } from "../types";

function formatCurrency(amount: number): string {
  if (amount >= 10000000) {
    return `₹${(amount / 10000000).toFixed(2)} Cr`;
  } else if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(2)} L`;
  }
  return `₹${amount.toLocaleString("en-IN")}`;
}

export default function Reports() {
  const [activeTab, setActiveTab] = useState<"overview" | "collection" | "npa" | "disbursement">("overview");
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [collectionReport, setCollectionReport] = useState<CollectionReport | null>(null);
  const [npaReport, setNPAReport] = useState<NPAReport | null>(null);
  const [disbursementReport, setDisbursementReport] = useState<{
    total_disbursed: number;
    total_amount: number;
    by_loan_type: Record<string, number>;
  } | null>(null);

  useEffect(() => {
    fetchAllReports();
  }, []);

  async function fetchAllReports() {
    setLoading(true);
    try {
      const [metricsData, collectionData, npaData, disbursementData] = await Promise.all([
        getDashboardMetrics(),
        getCollectionReport(),
        getNPAReport(),
        getDisbursementReport(),
      ]);
      setMetrics(metricsData);
      setCollectionReport(collectionData);
      setNPAReport(npaData);
      setDisbursementReport(disbursementData);
    } catch (error) {
      console.error("Failed to fetch reports:", error);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <>
        <Header title="Reports & Analytics" />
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

  return (
    <>
      <Header title="Reports & Analytics" />
      <div className="page-content">
        {/* Tabs */}
        <div className="tabs mb-6">
          <button
            className={`tab ${activeTab === "overview" ? "active" : ""}`}
            onClick={() => setActiveTab("overview")}
          >
            <BarChart3 size={16} className="mr-2" />
            Overview
          </button>
          <button
            className={`tab ${activeTab === "collection" ? "active" : ""}`}
            onClick={() => setActiveTab("collection")}
          >
            <DollarSign size={16} className="mr-2" />
            Collection
          </button>
          <button
            className={`tab ${activeTab === "npa" ? "active" : ""}`}
            onClick={() => setActiveTab("npa")}
          >
            <AlertTriangle size={16} className="mr-2" />
            NPA Analysis
          </button>
          <button
            className={`tab ${activeTab === "disbursement" ? "active" : ""}`}
            onClick={() => setActiveTab("disbursement")}
          >
            <TrendingUp size={16} className="mr-2" />
            Disbursement
          </button>
        </div>

        {/* Overview Tab */}
        {activeTab === "overview" && metrics && (
          <>
            {/* Summary Stats */}
            <div className="stats-grid mb-6">
              <div className="stat-card">
                <div className="stat-card-header">
                  <div className="stat-card-icon primary">
                    <FileText size={20} />
                  </div>
                </div>
                <div className="stat-card-label">Total Applications</div>
                <div className="stat-card-value">{metrics.total_applications}</div>
              </div>
              <div className="stat-card">
                <div className="stat-card-header">
                  <div className="stat-card-icon success">
                    <DollarSign size={20} />
                  </div>
                </div>
                <div className="stat-card-label">Total Disbursed</div>
                <div className="stat-card-value">{formatCurrency(metrics.total_disbursed_amount)}</div>
              </div>
              <div className="stat-card">
                <div className="stat-card-header">
                  <div className="stat-card-icon warning">
                    <TrendingUp size={20} />
                  </div>
                </div>
                <div className="stat-card-label">Outstanding</div>
                <div className="stat-card-value">{formatCurrency(metrics.total_outstanding)}</div>
              </div>
              <div className="stat-card">
                <div className="stat-card-header">
                  <div className="stat-card-icon error">
                    <AlertTriangle size={20} />
                  </div>
                </div>
                <div className="stat-card-label">NPA Count</div>
                <div className="stat-card-value">{metrics.npa_count}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6">
              {/* Applications by Status */}
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">Applications by Status</h3>
                </div>
                <div className="card-body">
                  {Object.entries(metrics.applications_by_status).map(([status, count]) => (
                    <div key={status} className="flex items-center justify-between py-2 border-b" style={{ borderColor: "var(--color-gray-100)" }}>
                      <span className="text-sm">{status.replace(/_/g, " ")}</span>
                      <div className="flex items-center gap-4">
                        <div className="progress-bar" style={{ width: "100px" }}>
                          <div
                            className="progress-bar-fill"
                            style={{
                              width: `${(count / metrics.total_applications) * 100}%`,
                            }}
                          />
                        </div>
                        <span className="font-semibold w-8 text-right">{count}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Applications by Type */}
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">Applications by Loan Type</h3>
                </div>
                <div className="card-body">
                  {Object.entries(metrics.applications_by_type).map(([type, count]) => {
                    const colors: Record<string, string> = {
                      PERSONAL: "#4f46e5",
                      HOME: "#10b981",
                      AUTO: "#f59e0b",
                      SME: "#8b5cf6",
                    };
                    return (
                      <div key={type} className="flex items-center justify-between py-3">
                        <div className="flex items-center gap-3">
                          <div
                            className="w-4 h-4 rounded"
                            style={{ background: colors[type] || "#6b7280" }}
                          />
                          <span className="font-medium">{type}</span>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="progress-bar" style={{ width: "150px" }}>
                            <div
                              className="progress-bar-fill"
                              style={{
                                width: `${(count / metrics.total_applications) * 100}%`,
                                background: colors[type] || "#6b7280",
                              }}
                            />
                          </div>
                          <span className="font-bold">{count}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Risk Distribution */}
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">Risk Distribution</h3>
                </div>
                <div className="card-body">
                  <div className="grid grid-cols-4 gap-4">
                    {["LOW", "MEDIUM", "HIGH", "VERY_HIGH"].map((level) => {
                      const count = metrics.risk_distribution?.[level] || 0;
                      const colors: Record<string, string> = {
                        LOW: "var(--color-success-500)",
                        MEDIUM: "var(--color-warning-500)",
                        HIGH: "#d97706",
                        VERY_HIGH: "var(--color-error-500)",
                      };
                      return (
                        <div key={level} className="text-center p-4 rounded-lg" style={{ background: "var(--color-gray-50)" }}>
                          <div
                            className="text-3xl font-bold mb-2"
                            style={{ color: colors[level] }}
                          >
                            {count}
                          </div>
                          <div className="text-xs text-gray-500">{level.replace("_", " ")}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Today's Summary */}
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">Today's Summary</h3>
                </div>
                <div className="card-body">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 rounded-lg" style={{ background: "var(--color-success-50)" }}>
                      <div className="text-sm text-gray-600 mb-1">Approved</div>
                      <div className="text-2xl font-bold" style={{ color: "var(--color-success-600)" }}>
                        {metrics.approved_today}
                      </div>
                    </div>
                    <div className="p-4 rounded-lg" style={{ background: "var(--color-error-50)" }}>
                      <div className="text-sm text-gray-600 mb-1">Rejected</div>
                      <div className="text-2xl font-bold" style={{ color: "var(--color-error-600)" }}>
                        {metrics.rejected_today}
                      </div>
                    </div>
                    <div className="p-4 rounded-lg" style={{ background: "var(--color-primary-50)" }}>
                      <div className="text-sm text-gray-600 mb-1">Pending</div>
                      <div className="text-2xl font-bold" style={{ color: "var(--color-primary-600)" }}>
                        {metrics.pending_applications}
                      </div>
                    </div>
                    <div className="p-4 rounded-lg" style={{ background: "var(--color-success-50)" }}>
                      <div className="text-sm text-gray-600 mb-1">Collection</div>
                      <div className="text-2xl font-bold" style={{ color: "var(--color-success-600)" }}>
                        {formatCurrency(metrics.collection_today)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {/* Collection Tab */}
        {activeTab === "collection" && collectionReport && (
          <div className="grid grid-cols-2 gap-6">
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Collection Summary</h3>
              </div>
              <div className="card-body">
                <div className="detail-grid">
                  <div className="detail-item">
                    <div className="detail-label">Report Date</div>
                    <div className="detail-value">{collectionReport.date}</div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-label">Total Due</div>
                    <div className="detail-value">{formatCurrency(collectionReport.total_due)}</div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-label">Total Collected</div>
                    <div className="detail-value text-success">{formatCurrency(collectionReport.total_collected)}</div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-label">Collection Rate</div>
                    <div className="detail-value">
                      <span className={collectionReport.collection_rate >= 90 ? "text-success" : collectionReport.collection_rate >= 70 ? "text-warning" : "text-error"}>
                        {collectionReport.collection_rate.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Overdue Buckets</h3>
              </div>
              <div className="card-body">
                {Object.entries(collectionReport.overdue_buckets).map(([bucket, count]) => (
                  <div key={bucket} className="flex items-center justify-between py-3 border-b" style={{ borderColor: "var(--color-gray-100)" }}>
                    <span className="font-medium">{bucket}</span>
                    <span className="font-bold">{count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* NPA Tab */}
        {activeTab === "npa" && npaReport && (
          <div className="grid grid-cols-2 gap-6">
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">NPA Summary</h3>
              </div>
              <div className="card-body">
                <div className="stats-grid">
                  <div className="stat-card">
                    <div className="stat-card-label">NPA Accounts</div>
                    <div className="stat-card-value text-error">{npaReport.total_npa_accounts}</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-card-label">NPA Amount</div>
                    <div className="stat-card-value text-error">{formatCurrency(npaReport.total_npa_amount)}</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h3 className="card-title">NPA by Loan Type</h3>
              </div>
              <div className="card-body">
                {Object.entries(npaReport.npa_by_loan_type).map(([type, count]) => (
                  <div key={type} className="flex items-center justify-between py-3 border-b" style={{ borderColor: "var(--color-gray-100)" }}>
                    <span className="font-medium">{type}</span>
                    <span className="font-bold">{count}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="card col-span-2">
              <div className="card-header">
                <h3 className="card-title">Aging Analysis</h3>
              </div>
              <div className="card-body">
                <div className="grid grid-cols-5 gap-4">
                  {Object.entries(npaReport.aging_analysis).map(([bucket, count]) => (
                    <div key={bucket} className="text-center p-4 rounded-lg" style={{ background: "var(--color-gray-50)" }}>
                      <div className="text-2xl font-bold mb-1">{count}</div>
                      <div className="text-sm text-gray-500">{bucket} DPD</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Disbursement Tab */}
        {activeTab === "disbursement" && disbursementReport && (
          <div className="grid grid-cols-2 gap-6">
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Disbursement Summary</h3>
              </div>
              <div className="card-body">
                <div className="stats-grid">
                  <div className="stat-card">
                    <div className="stat-card-label">Total Disbursed</div>
                    <div className="stat-card-value">{disbursementReport.total_disbursed}</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-card-label">Total Amount</div>
                    <div className="stat-card-value">{formatCurrency(disbursementReport.total_amount)}</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Disbursement by Loan Type</h3>
              </div>
              <div className="card-body">
                {Object.entries(disbursementReport.by_loan_type).map(([type, amount]) => (
                  <div key={type} className="flex items-center justify-between py-3 border-b" style={{ borderColor: "var(--color-gray-100)" }}>
                    <span className="font-medium">{type}</span>
                    <span className="font-bold">{formatCurrency(amount)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

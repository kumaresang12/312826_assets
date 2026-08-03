import { useEffect, useState } from "react";
import { TrendingUp, TrendingDown, PieChart, BarChart3 } from "lucide-react";
import { getAnalyticsSummary, getAnalyticsTrends } from "../api-client";
import type { AnalyticsSummary, AnalyticsTrends } from "../types";

export default function Analytics() {
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [trends, setTrends] = useState<AnalyticsTrends | null>(null);
  const [period, setPeriod] = useState<"week" | "month">("month");
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSummary();
  }, [period]);

  useEffect(() => {
    loadTrends();
  }, [days]);

  const loadSummary = async () => {
    try {
      const data = await getAnalyticsSummary(period);
      setSummary(data);
    } catch (error) {
      console.error("Failed to load summary:", error);
    }
  };

  const loadTrends = async () => {
    try {
      setLoading(true);
      const data = await getAnalyticsTrends(days);
      setTrends(data);
    } catch (error) {
      console.error("Failed to load trends:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: string | number): string => {
    const num = typeof amount === "string" ? parseFloat(amount) : amount;
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(num);
  };

  const formatDate = (dateStr: string): string => {
    return new Date(dateStr).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  };

  const getCategoryColor = (categoryName: string): string => {
    const colors: Record<string, string> = {
      "Food & Dining": "#ef4444",
      Transportation: "#3b82f6",
      Shopping: "#8b5cf6",
      Entertainment: "#ec4899",
      "Bills & Utilities": "#f59e0b",
      Healthcare: "#10b981",
      "Personal Care": "#06b6d4",
      Other: "#6b7280",
    };
    return colors[categoryName] || "#6b7280";
  };

  if (loading && !summary && !trends) {
    return (
      <div className="loading">
        <div className="spinner" />
      </div>
    );
  }

  const maxDailyTotal = trends
    ? Math.max(...trends.daily_totals.map((d) => parseFloat(d.total)), 1)
    : 1;

  // Calculate pie chart segments
  const pieSegments =
    summary?.category_breakdown.map((cat, index, arr) => {
      const startAngle = arr.slice(0, index).reduce((sum, c) => sum + c.percentage, 0) * 3.6;
      return {
        ...cat,
        startAngle,
        color: getCategoryColor(cat.category_name),
      };
    }) || [];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Analytics</h1>
        <p className="page-subtitle">Insights into your spending patterns</p>
      </div>

      {/* Summary Cards */}
      <div className="card-grid" style={{ marginBottom: "var(--spacing-8)" }}>
        <div className="stat-card">
          <div className="stat-content">
            <div className="stat-label flex items-center justify-between">
              <span>
                Total Spent{" "}
                <select
                  value={period}
                  onChange={(e) => setPeriod(e.target.value as "week" | "month")}
                  style={{
                    border: "none",
                    background: "transparent",
                    color: "var(--color-primary-600)",
                    cursor: "pointer",
                    fontWeight: 500,
                  }}
                >
                  <option value="week">This Week</option>
                  <option value="month">This Month</option>
                </select>
              </span>
            </div>
            <div className="stat-value">
              {summary ? formatCurrency(summary.total_spent) : "$0.00"}
            </div>
            {summary && (
              <div
                className={`stat-change ${
                  summary.comparison.change_percentage >= 0 ? "negative" : "positive"
                }`}
              >
                {summary.comparison.change_percentage >= 0 ? (
                  <TrendingUp size={14} />
                ) : (
                  <TrendingDown size={14} />
                )}
                {Math.abs(summary.comparison.change_percentage).toFixed(1)}% vs previous {period}
              </div>
            )}
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-content">
            <div className="stat-label">Daily Average</div>
            <div className="stat-value">
              {summary ? formatCurrency(summary.daily_average) : "$0.00"}
            </div>
            <div className="stat-change" style={{ color: "var(--color-gray-500)" }}>
              Based on {summary?.expense_count || 0} transactions
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-content">
            <div className="stat-label">Week over Week</div>
            <div className="stat-value">
              {trends ? `${trends.weekly_change_percentage >= 0 ? "+" : ""}${trends.weekly_change_percentage.toFixed(1)}%` : "0%"}
            </div>
            <div
              className={`stat-change ${
                (trends?.weekly_change_percentage ?? 0) >= 0 ? "negative" : "positive"
              }`}
            >
              {(trends?.weekly_change_percentage ?? 0) >= 0 ? (
                <>
                  <TrendingUp size={14} /> Spending increased
                </>
              ) : (
                <>
                  <TrendingDown size={14} /> Spending decreased
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="card-grid" style={{ gridTemplateColumns: "1.5fr 1fr" }}>
        {/* Daily Spending Trend */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title flex items-center gap-2">
              <BarChart3 size={20} />
              Daily Spending
            </h3>
            <select
              value={days}
              onChange={(e) => setDays(parseInt(e.target.value))}
              className="filter-input"
              style={{ width: "auto" }}
            >
              <option value={7}>Last 7 days</option>
              <option value={14}>Last 14 days</option>
              <option value={30}>Last 30 days</option>
              <option value={60}>Last 60 days</option>
            </select>
          </div>

          {trends && (
            <>
              <div className="bar-chart" style={{ height: "220px" }}>
                {trends.daily_totals.map((day) => (
                  <div
                    key={day.date}
                    className="bar"
                    style={{
                      height: `${(parseFloat(day.total) / maxDailyTotal) * 100}%`,
                      minHeight: parseFloat(day.total) > 0 ? "4px" : "0",
                      backgroundColor:
                        parseFloat(day.total) > 0
                          ? "var(--color-primary-500)"
                          : "var(--color-gray-200)",
                    }}
                    title={`${formatDate(day.date)}: ${formatCurrency(day.total)}`}
                  />
                ))}
              </div>
              <div
                className="flex justify-between mt-4"
                style={{ fontSize: "var(--font-size-xs)", color: "var(--color-gray-400)" }}
              >
                <span>{formatDate(trends.daily_totals[0]?.date || "")}</span>
                <span>
                  {formatDate(trends.daily_totals[trends.daily_totals.length - 1]?.date || "")}
                </span>
              </div>
            </>
          )}
        </div>

        {/* Category Breakdown */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title flex items-center gap-2">
              <PieChart size={20} />
              By Category
            </h3>
          </div>

          {summary && summary.category_breakdown.length > 0 ? (
            <div className="pie-chart-container">
              {/* Simple CSS Pie Chart */}
              <div
                className="pie-chart"
                style={{
                  background: generateConicGradient(pieSegments),
                }}
              />
              <div className="pie-legend">
                {summary.category_breakdown.map((cat) => (
                  <div key={cat.category_id} className="pie-legend-item">
                    <div
                      className="pie-legend-color"
                      style={{ backgroundColor: getCategoryColor(cat.category_name) }}
                    />
                    <span className="pie-legend-label truncate">{cat.category_name}</span>
                    <span className="pie-legend-value">{formatCurrency(cat.total)}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p
              style={{
                textAlign: "center",
                color: "var(--color-gray-500)",
                padding: "var(--spacing-8)",
              }}
            >
              No expense data available
            </p>
          )}
        </div>
      </div>

      {/* Category Details Table */}
      {summary && summary.category_breakdown.length > 0 && (
        <div className="card mt-6">
          <div className="card-header">
            <h3 className="card-title">Category Details</h3>
          </div>
          <div className="table-container" style={{ border: "none", boxShadow: "none" }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th className="text-right">Amount</th>
                  <th className="text-right">Percentage</th>
                  <th style={{ width: "40%" }}>Share</th>
                </tr>
              </thead>
              <tbody>
                {summary.category_breakdown.map((cat) => (
                  <tr key={cat.category_id}>
                    <td>
                      <span
                        className="category-badge"
                        style={{
                          backgroundColor: `${getCategoryColor(cat.category_name)}15`,
                          color: getCategoryColor(cat.category_name),
                        }}
                      >
                        <span
                          className="category-dot"
                          style={{ backgroundColor: getCategoryColor(cat.category_name) }}
                        />
                        {cat.category_name}
                      </span>
                    </td>
                    <td className="text-right font-mono" style={{ fontWeight: 500 }}>
                      {formatCurrency(cat.total)}
                    </td>
                    <td className="text-right">{cat.percentage.toFixed(1)}%</td>
                    <td>
                      <div
                        style={{
                          height: "8px",
                          backgroundColor: "var(--color-gray-100)",
                          borderRadius: "var(--radius-full)",
                          overflow: "hidden",
                        }}
                      >
                        <div
                          style={{
                            width: `${cat.percentage}%`,
                            height: "100%",
                            backgroundColor: getCategoryColor(cat.category_name),
                            borderRadius: "var(--radius-full)",
                            transition: "width 0.3s ease",
                          }}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function generateConicGradient(
  segments: { category_name: string; percentage: number; color: string }[]
): string {
  if (segments.length === 0) {
    return "var(--color-gray-200)";
  }

  let gradient = "conic-gradient(";
  let currentAngle = 0;

  segments.forEach((seg, index) => {
    const endAngle = currentAngle + seg.percentage * 3.6;
    gradient += `${seg.color} ${currentAngle}deg ${endAngle}deg`;
    if (index < segments.length - 1) {
      gradient += ", ";
    }
    currentAngle = endAngle;
  });

  gradient += ")";
  return gradient;
}

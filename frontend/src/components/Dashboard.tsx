import { useEffect, useState } from "react";
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  CreditCard,
  Calendar,
  Plus,
} from "lucide-react";
import { getAnalyticsSummary, getAnalyticsTrends, getReminders } from "../api-client";
import type { AnalyticsSummary, AnalyticsTrends, Reminder } from "../types";

interface DashboardProps {
  onAddExpense: () => void;
}

export default function Dashboard({ onAddExpense }: DashboardProps) {
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [trends, setTrends] = useState<AnalyticsTrends | null>(null);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [period, setPeriod] = useState<"week" | "month">("month");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [period]);

  const loadData = async () => {
    try {
      const [summaryData, trendsData, remindersData] = await Promise.all([
        getAnalyticsSummary(period),
        getAnalyticsTrends(30),
        getReminders(),
      ]);
      setSummary(summaryData);
      setTrends(trendsData);
      setReminders(remindersData.data.slice(0, 5));
    } catch (error) {
      console.error("Failed to load dashboard data:", error);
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

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner" />
      </div>
    );
  }

  const maxDailyTotal = trends
    ? Math.max(...trends.daily_totals.map((d) => parseFloat(d.total)), 1)
    : 1;

  return (
    <div>
      <div className="page-header flex justify-between items-center">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Overview of your spending</p>
        </div>
        <div className="flex gap-2">
          <select
            className="filter-input"
            value={period}
            onChange={(e) => setPeriod(e.target.value as "week" | "month")}
          >
            <option value="week">This Week</option>
            <option value="month">This Month</option>
          </select>
          <button className="btn btn-primary" onClick={onAddExpense}>
            <Plus size={18} />
            Add Expense
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="card-grid">
        <div className="stat-card">
          <div className="stat-icon primary">
            <DollarSign size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-label">Total Spent</div>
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
                {Math.abs(summary.comparison.change_percentage).toFixed(1)}% vs last{" "}
                {period}
              </div>
            )}
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon success">
            <CreditCard size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-label">Transactions</div>
            <div className="stat-value">{summary?.expense_count ?? 0}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon warning">
            <Calendar size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-label">Daily Average</div>
            <div className="stat-value">
              {summary ? formatCurrency(summary.daily_average) : "$0.00"}
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="card-grid" style={{ gridTemplateColumns: "2fr 1fr" }}>
        {/* Spending Trend Chart */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Spending Trend (Last 30 Days)</h3>
            {trends && (
              <div
                className={`stat-change ${
                  trends.weekly_change_percentage >= 0 ? "negative" : "positive"
                }`}
              >
                {trends.weekly_change_percentage >= 0 ? (
                  <TrendingUp size={14} />
                ) : (
                  <TrendingDown size={14} />
                )}
                {Math.abs(trends.weekly_change_percentage).toFixed(1)}% this week
              </div>
            )}
          </div>
          <div className="bar-chart">
            {trends?.daily_totals.map((day) => (
              <div
                key={day.date}
                className="bar"
                style={{
                  height: `${(parseFloat(day.total) / maxDailyTotal) * 100}%`,
                  minHeight: parseFloat(day.total) > 0 ? "4px" : "0",
                }}
                title={`${formatDate(day.date)}: ${formatCurrency(day.total)}`}
              />
            ))}
          </div>
        </div>

        {/* Category Breakdown */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">By Category</h3>
          </div>
          {summary && summary.category_breakdown.length > 0 ? (
            <div className="pie-legend">
              {summary.category_breakdown.slice(0, 6).map((cat) => (
                <div key={cat.category_id} className="pie-legend-item">
                  <div
                    className="pie-legend-color"
                    style={{ backgroundColor: getCategoryColor(cat.category_name) }}
                  />
                  <span className="pie-legend-label truncate">{cat.category_name}</span>
                  <span className="pie-legend-value">{cat.percentage.toFixed(0)}%</span>
                </div>
              ))}
            </div>
          ) : (
            <p
              style={{
                textAlign: "center",
                color: "var(--color-gray-500)",
                padding: "var(--spacing-4)",
              }}
            >
              No expenses yet
            </p>
          )}
        </div>
      </div>

      {/* Upcoming Reminders */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Upcoming Payments</h3>
        </div>
        {reminders.length > 0 ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-3)" }}>
            {reminders.map((reminder) => (
              <div
                key={reminder.recurring_expense_id}
                className={`reminder-card ${reminder.is_overdue ? "overdue" : ""}`}
              >
                <div className="reminder-info">
                  <div className="reminder-name">{reminder.name}</div>
                  <div className="reminder-meta">
                    {reminder.is_overdue
                      ? `Overdue by ${Math.abs(reminder.days_until_due)} days`
                      : reminder.days_until_due === 0
                      ? "Due today"
                      : `Due in ${reminder.days_until_due} days`}{" "}
                    • {reminder.category_name}
                  </div>
                </div>
                <div className="reminder-amount">{formatCurrency(reminder.amount)}</div>
              </div>
            ))}
          </div>
        ) : (
          <p
            style={{
              textAlign: "center",
              color: "var(--color-gray-500)",
              padding: "var(--spacing-4)",
            }}
          >
            No upcoming payments
          </p>
        )}
      </div>
    </div>
  );
}

function getCategoryColor(categoryName: string): string {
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
}

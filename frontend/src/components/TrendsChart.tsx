import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import type { TrendDataPoint } from "../types";

interface TrendsChartProps {
  data: TrendDataPoint[];
  period: string;
  isLoading: boolean;
  onPeriodChange: (period: "day" | "week" | "month") => void;
}

export default function TrendsChart({ data, period, isLoading, onPeriodChange }: TrendsChartProps) {
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    if (period === "month") {
      return date.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
    }
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  const chartData = data.map((item) => ({
    ...item,
    formattedDate: formatDate(item.date),
  }));

  return (
    <div className="chart-container">
      <div className="chart-header">
        <h3 className="chart-title">Average Rating Over Time</h3>
        <div className="period-selector">
          {(["day", "week", "month"] as const).map((p) => (
            <button
              key={p}
              className={`period-btn ${period === p ? "active" : ""}`}
              onClick={() => onPeriodChange(p)}
            >
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="loading-container" style={{ height: 300 }}>
          <div className="loading-spinner" />
        </div>
      ) : chartData.length === 0 ? (
        <div className="empty-state" style={{ padding: "var(--spacing-8)" }}>
          <p className="empty-state-description">No data available for the selected period</p>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis
              dataKey="formattedDate"
              tick={{ fill: "#6b7280", fontSize: 12 }}
              tickLine={{ stroke: "#e5e7eb" }}
            />
            <YAxis
              domain={[0, 5]}
              ticks={[0, 1, 2, 3, 4, 5]}
              tick={{ fill: "#6b7280", fontSize: 12 }}
              tickLine={{ stroke: "#e5e7eb" }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "white",
                border: "1px solid #e5e7eb",
                borderRadius: "8px",
                boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
              }}
              formatter={(value: number) => [value.toFixed(2), "Avg Rating"]}
              labelFormatter={(label) => `Date: ${label}`}
            />
            <Line
              type="monotone"
              dataKey="averageRating"
              stroke="#6366f1"
              strokeWidth={2}
              dot={{ fill: "#6366f1", strokeWidth: 2 }}
              activeDot={{ r: 6, fill: "#4f46e5" }}
            />
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}

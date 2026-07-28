import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import type { RatingDistributionItem } from "../types";

interface RatingDistributionChartProps {
  data: RatingDistributionItem[];
  isLoading: boolean;
}

const COLORS = ["#ef4444", "#f97316", "#fbbf24", "#84cc16", "#10b981"];

export default function RatingDistributionChart({ data, isLoading }: RatingDistributionChartProps) {
  if (isLoading) {
    return (
      <div className="chart-container">
        <div className="chart-header">
          <h3 className="chart-title">Rating Distribution</h3>
        </div>
        <div className="loading-container" style={{ height: 300 }}>
          <div className="loading-spinner" />
        </div>
      </div>
    );
  }

  const chartData = data.map((item) => ({
    name: `${item.rating} Star${item.rating > 1 ? "s" : ""}`,
    count: item.count,
    percentage: item.percentage,
    rating: item.rating,
  }));

  return (
    <div className="chart-container">
      <div className="chart-header">
        <h3 className="chart-title">Rating Distribution</h3>
      </div>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis dataKey="name" tick={{ fill: "#6b7280", fontSize: 12 }} />
          <YAxis tick={{ fill: "#6b7280", fontSize: 12 }} />
          <Tooltip
            contentStyle={{
              backgroundColor: "white",
              border: "1px solid #e5e7eb",
              borderRadius: "8px",
              boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
            }}
            formatter={(value: number, name: string) => {
              if (name === "count") {
                return [`${value} responses`, "Count"];
              }
              return [value, name];
            }}
          />
          <Bar dataKey="count" radius={[4, 4, 0, 0]}>
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[entry.rating - 1]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

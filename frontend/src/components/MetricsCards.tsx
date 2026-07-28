import { MessageSquare, Star, TrendingUp, Clock } from "lucide-react";
import type { AnalyticsSummary } from "../types";

interface MetricsCardsProps {
  summary: AnalyticsSummary | null;
  isLoading: boolean;
}

export default function MetricsCards({ summary, isLoading }: MetricsCardsProps) {
  if (isLoading) {
    return (
      <div className="metrics-grid">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="metric-card">
            <div className="loading-spinner" />
          </div>
        ))}
      </div>
    );
  }

  if (!summary) {
    return null;
  }

  const fiveStarCount = summary.ratingBreakdown["5"] || 0;
  const oneStarCount = summary.ratingBreakdown["1"] || 0;
  const fiveStarPercent = summary.totalSubmissions > 0 
    ? Math.round((fiveStarCount / summary.totalSubmissions) * 100) 
    : 0;
  const oneStarPercent = summary.totalSubmissions > 0 
    ? Math.round((oneStarCount / summary.totalSubmissions) * 100) 
    : 0;

  return (
    <div className="metrics-grid">
      <div className="metric-card">
        <div className="metric-icon primary">
          <MessageSquare size={24} />
        </div>
        <div className="metric-content">
          <p className="metric-label">Total Submissions</p>
          <p className="metric-value">{summary.totalSubmissions.toLocaleString()}</p>
          <p className="metric-subtext">All time feedback entries</p>
        </div>
      </div>

      <div className="metric-card">
        <div className="metric-icon success">
          <Star size={24} />
        </div>
        <div className="metric-content">
          <p className="metric-label">Average Rating</p>
          <p className="metric-value">{summary.averageRating.toFixed(1)}</p>
          <p className="metric-subtext">Out of 5 stars</p>
        </div>
      </div>

      <div className="metric-card">
        <div className="metric-icon warning">
          <TrendingUp size={24} />
        </div>
        <div className="metric-content">
          <p className="metric-label">Rating Breakdown</p>
          <p className="metric-value">{fiveStarPercent}% / {oneStarPercent}%</p>
          <p className="metric-subtext">5-star vs 1-star ratings</p>
        </div>
      </div>

      <div className="metric-card">
        <div className="metric-icon primary">
          <Clock size={24} />
        </div>
        <div className="metric-content">
          <p className="metric-label">Recent Activity</p>
          <p className="metric-value">{summary.recentActivity.last24Hours}</p>
          <p className="metric-subtext">
            Submissions in last 24h ({summary.recentActivity.last7Days} in 7 days)
          </p>
        </div>
      </div>
    </div>
  );
}

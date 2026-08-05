import { useState, useEffect } from 'react'
import { get_calculation_stats } from '../api-client'
import type { StatsResponse } from '../types'

export default function DashboardPage() {
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadStats = async () => {
      try {
        setLoading(true);
        const data = await get_calculation_stats();
        setStats(data);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadStats();
  }, []);

  if (loading) {
    return (
      <div className="page">
        <div className="loading">
          <div className="spinner"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page">
        <div className="card">
          <div className="card-content">
            <p>Error loading stats: {error}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Calculator usage statistics and overview</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Calculations</div>
          <div className="stat-value">{stats.total_calculations}</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Recent Activity</div>
          <div className="stat-value">{stats.recent_activity}</div>
        </div>

        {stats.average_per_day !== undefined && (
          <div className="stat-card">
            <div className="stat-label">Average Per Day</div>
            <div className="stat-value">{stats.average_per_day.toFixed(1)}</div>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Operations Breakdown</h2>
        </div>
        <div className="card-content">
          <div className="stats-grid">
            {stats.operations_breakdown.add !== undefined && (
              <div className="stat-card">
                <div className="stat-label">Addition</div>
                <div className="stat-value">{stats.operations_breakdown.add}</div>
              </div>
            )}
            {stats.operations_breakdown.subtract !== undefined && (
              <div className="stat-card">
                <div className="stat-label">Subtraction</div>
                <div className="stat-value">{stats.operations_breakdown.subtract}</div>
              </div>
            )}
            {stats.operations_breakdown.multiply !== undefined && (
              <div className="stat-card">
                <div className="stat-label">Multiplication</div>
                <div className="stat-value">{stats.operations_breakdown.multiply}</div>
              </div>
            )}
            {stats.operations_breakdown.divide !== undefined && (
              <div className="stat-card">
                <div className="stat-label">Division</div>
                <div className="stat-value">{stats.operations_breakdown.divide}</div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
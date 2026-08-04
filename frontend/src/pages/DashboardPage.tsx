import { useState, useEffect } from 'react';
import { get_calculation_stats } from '../api-client';
import type { StatsResponse } from '../types';

export default function DashboardPage() {
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState<'today' | 'week' | 'month' | 'year' | 'all'>('all');

  const loadStats = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await get_calculation_stats(period);
      setStats(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, [period]);

  if (loading) {
    return <div className="loading">Loading statistics...</div>;
  }

  if (error) {
    return <div className="error-text">Error loading statistics: {error}</div>;
  }

  if (!stats) {
    return <div className="empty-state">No statistics available</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Calculator usage statistics</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Period</label>
          <select 
            className="filter-select" 
            value={period} 
            onChange={(e) => setPeriod(e.target.value as typeof period)}
          >
            <option value="today">Today</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
            <option value="year">This Year</option>
            <option value="all">All Time</option>
          </select>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{stats.total_calculations}</div>
          <div className="stat-label">Total Calculations</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-value">{stats.error_rate.toFixed(1)}%</div>
          <div className="stat-label">Error Rate</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-value">{stats.average_calculations_per_day.toFixed(1)}</div>
          <div className="stat-label">Avg per Day</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-value">{stats.most_used_operation || 'None'}</div>
          <div className="stat-label">Most Used Operation</div>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: '1rem' }}>Operation Counts</h3>
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-value">{stats.operation_counts.addition}</div>
            <div className="stat-label">Addition</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.operation_counts.subtraction}</div>
            <div className="stat-label">Subtraction</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.operation_counts.multiplication}</div>
            <div className="stat-label">Multiplication</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.operation_counts.division}</div>
            <div className="stat-label">Division</div>
          </div>
        </div>
      </div>
    </div>
  );
}
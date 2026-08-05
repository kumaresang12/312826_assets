import { useState, useEffect } from 'react';
import {
  BookOpen,
  BookCheck,
  Users,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Clock,
  RefreshCw,
} from 'lucide-react';
import * as api from '../api-client';
import type { StaffMetricsSummary, LibrarianMetrics, OperationalMetrics } from '../types';

export default function DashboardPage() {
  const [staffMetrics, setStaffMetrics] = useState<StaffMetricsSummary | null>(null);
  const [librarianMetrics, setLibrarianMetrics] = useState<LibrarianMetrics[]>([]);
  const [operationalMetrics, setOperationalMetrics] = useState<OperationalMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  const fetchData = async () => {
    try {
      setLoading(true);
      const [staff, librarians, operational] = await Promise.all([
        api.getStaffMetrics(),
        api.getLibrarianMetrics(),
        api.getOperationalMetrics(),
      ]);
      setStaffMetrics(staff);
      setLibrarianMetrics(librarians);
      setOperationalMetrics(operational);
      setLastRefresh(new Date());
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // Auto-refresh every 5 minutes
    const interval = setInterval(fetchData, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  if (loading && !staffMetrics) {
    return (
      <>
        <div className="page-header">
          <h1 className="page-title">Staff Activity Dashboard</h1>
        </div>
        <div className="page-content">
          <div className="loading">
            <div className="spinner"></div>
          </div>
        </div>
      </>
    );
  }

  const maxTransactions = Math.max(
    ...librarianMetrics.map((m) => m.total_transactions),
    1
  );

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Staff Activity Dashboard</h1>
        <div className="page-actions">
          <span className="text-sm text-gray-500">
            <Clock size={14} style={{ display: 'inline', marginRight: '4px' }} />
            Last updated: {lastRefresh.toLocaleTimeString()}
          </span>
          <button className="btn btn-secondary" onClick={fetchData} disabled={loading}>
            <RefreshCw size={16} className={loading ? 'spinner' : ''} />
            Refresh
          </button>
        </div>
      </div>

      <div className="page-content">
        {error && <div className="alert alert-danger">{error}</div>}

        {/* Staff Metrics Summary */}
        <div className="metrics-grid">
          <div className="metric-card">
            <div className="metric-card-header">
              <span className="metric-label">Books Issued Today</span>
              <div className="metric-icon blue">
                <BookOpen size={20} />
              </div>
            </div>
            <div className="metric-value">{staffMetrics?.total_issued_today || 0}</div>
            <div className="metric-trend positive">
              <TrendingUp size={14} />
              <span>Week: {staffMetrics?.total_issued_week || 0}</span>
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-card-header">
              <span className="metric-label">Books Returned Today</span>
              <div className="metric-icon green">
                <BookCheck size={20} />
              </div>
            </div>
            <div className="metric-value">{staffMetrics?.total_returned_today || 0}</div>
            <div className="metric-trend positive">
              <TrendingUp size={14} />
              <span>Week: {staffMetrics?.total_returned_week || 0}</span>
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-card-header">
              <span className="metric-label">Active Members</span>
              <div className="metric-icon blue">
                <Users size={20} />
              </div>
            </div>
            <div className="metric-value">{operationalMetrics?.total_active_members || 0}</div>
            <div className="metric-trend">
              <span className="text-gray-500">Total registered</span>
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-card-header">
              <span className="metric-label">Overdue Books</span>
              <div className="metric-icon red">
                <AlertTriangle size={20} />
              </div>
            </div>
            <div className="metric-value">{operationalMetrics?.overdue_books || 0}</div>
            <div className="metric-trend negative">
              <span>Requires attention</span>
            </div>
          </div>
        </div>

        {/* Trends Row */}
        <div className="metrics-grid" style={{ marginBottom: '24px' }}>
          <div className="metric-card">
            <div className="metric-card-header">
              <span className="metric-label">This Month Issued</span>
              <div className="metric-icon blue">
                <BookOpen size={20} />
              </div>
            </div>
            <div className="metric-value">{staffMetrics?.total_issued_month || 0}</div>
            <div className={`metric-trend ${(staffMetrics?.issued_trend_percent || 0) >= 0 ? 'positive' : 'negative'}`}>
              {(staffMetrics?.issued_trend_percent || 0) >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
              <span>{Math.abs(staffMetrics?.issued_trend_percent || 0)}% vs last week</span>
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-card-header">
              <span className="metric-label">This Month Returned</span>
              <div className="metric-icon green">
                <BookCheck size={20} />
              </div>
            </div>
            <div className="metric-value">{staffMetrics?.total_returned_month || 0}</div>
            <div className={`metric-trend ${(staffMetrics?.returned_trend_percent || 0) >= 0 ? 'positive' : 'negative'}`}>
              {(staffMetrics?.returned_trend_percent || 0) >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
              <span>{Math.abs(staffMetrics?.returned_trend_percent || 0)}% vs last week</span>
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-card-header">
              <span className="metric-label">Total Books</span>
              <div className="metric-icon blue">
                <BookOpen size={20} />
              </div>
            </div>
            <div className="metric-value">{operationalMetrics?.total_books || 0}</div>
            <div className="metric-trend">
              <span className="text-gray-500">{operationalMetrics?.books_on_loan || 0} on loan ({operationalMetrics?.books_on_loan_percent || 0}%)</span>
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-card-header">
              <span className="metric-label">Avg Loan Duration</span>
              <div className="metric-icon orange">
                <Clock size={20} />
              </div>
            </div>
            <div className="metric-value">{operationalMetrics?.average_loan_duration_days || 0}</div>
            <div className="metric-trend">
              <span className="text-gray-500">days average</span>
            </div>
          </div>
        </div>

        {/* Librarian Performance Chart */}
        <div className="grid-2">
          <div className="chart-container">
            <h3 className="chart-title">Staff Performance (Last 30 Days)</h3>
            <div className="bar-chart">
              {librarianMetrics.map((metric) => (
                <div key={metric.user_id} className="bar-chart-item">
                  <div className="bar-chart-label" title={metric.user_name}>
                    {metric.user_name}
                  </div>
                  <div className="bar-chart-bar-container">
                    <div
                      className="bar-chart-bar issued"
                      style={{ width: `${(metric.books_issued / maxTransactions) * 100}%` }}
                    />
                  </div>
                  <div className="bar-chart-value">{metric.books_issued}</div>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-4 mt-4 text-sm">
              <div className="flex items-center gap-2">
                <div style={{ width: '12px', height: '12px', backgroundColor: 'var(--color-primary-500)', borderRadius: '2px' }}></div>
                <span>Books Issued</span>
              </div>
            </div>
          </div>

          <div className="chart-container">
            <h3 className="chart-title">Returns by Staff (Last 30 Days)</h3>
            <div className="bar-chart">
              {librarianMetrics.map((metric) => (
                <div key={metric.user_id} className="bar-chart-item">
                  <div className="bar-chart-label" title={metric.user_name}>
                    {metric.user_name}
                  </div>
                  <div className="bar-chart-bar-container">
                    <div
                      className="bar-chart-bar returned"
                      style={{ width: `${(metric.books_returned / maxTransactions) * 100}%` }}
                    />
                  </div>
                  <div className="bar-chart-value">{metric.books_returned}</div>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-4 mt-4 text-sm">
              <div className="flex items-center gap-2">
                <div style={{ width: '12px', height: '12px', backgroundColor: 'var(--color-success-500)', borderRadius: '2px' }}></div>
                <span>Books Returned</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

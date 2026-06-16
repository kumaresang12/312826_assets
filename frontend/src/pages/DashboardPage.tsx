import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary, get_claims_trend, get_denial_analysis } from '../api-client';
import type { DashboardSummary, ClaimsTrend, DenialAnalysis } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [trend, setTrend] = useState<ClaimsTrend | null>(null);
  const [denialAnalysis, setDenialAnalysis] = useState<DenialAnalysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState<'7d' | '30d' | '90d'>('30d');

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [s, t, d] = await Promise.all([
        get_dashboard_summary(),
        get_claims_trend(period),
        get_denial_analysis(),
      ]);
      setSummary(s);
      setTrend(t);
      setDenialAnalysis(d);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [period]);

  const formatCurrency = (val: number) => `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const formatPercent = (val: number) => `${val.toFixed(1)}%`;

  if (loading) {
    return <div className="loading-spinner"><div className="spinner"></div></div>;
  }

  if (error) {
    return (
      <div className="empty-state">
        <div className="empty-icon">⚠️</div>
        <div className="empty-title">Error loading dashboard</div>
        <div className="empty-text">{error}</div>
        <button className="btn btn-primary" onClick={loadData}>Retry</button>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Overview of billing and claims performance</p>
        </div>
        <button className="btn btn-secondary" onClick={loadData}>🔄 Refresh</button>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/claims?status=submitted')}>
          <div className="stat-header">
            <div className="stat-icon blue">📋</div>
          </div>
          <div className="stat-value">{summary?.total_claims_mtd ?? 0}</div>
          <div className="stat-label">Claims Submitted (MTD)</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/claims?status=draft')}>
          <div className="stat-header">
            <div className="stat-icon yellow">⏳</div>
          </div>
          <div className="stat-value">{summary?.pending_claims ?? 0}</div>
          <div className="stat-label">Pending Claims</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/denials?status=new')}>
          <div className="stat-header">
            <div className="stat-icon red">❌</div>
          </div>
          <div className="stat-value">{summary?.denied_claims ?? 0}</div>
          <div className="stat-label">Denied Claims</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/payments?status=variance')}>
          <div className="stat-header">
            <div className="stat-icon purple">📈</div>
          </div>
          <div className="stat-value">{formatCurrency(summary?.ar_over_90_days ?? 0)}</div>
          <div className="stat-label">AR Over 90 Days</div>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-header">
            <div className="stat-icon green">💵</div>
          </div>
          <div className="stat-value">{formatCurrency(summary?.total_billed_mtd ?? 0)}</div>
          <div className="stat-label">Total Billed (MTD)</div>
        </div>
        <div className="stat-card">
          <div className="stat-header">
            <div className="stat-icon teal">💰</div>
          </div>
          <div className="stat-value">{formatCurrency(summary?.total_collected_mtd ?? 0)}</div>
          <div className="stat-label">Total Collected (MTD)</div>
        </div>
        <div className="stat-card">
          <div className="stat-header">
            <div className="stat-icon blue">📊</div>
          </div>
          <div className="stat-value">{formatPercent(summary?.collection_rate ?? 0)}</div>
          <div className="stat-label">Collection Rate</div>
        </div>
        <div className="stat-card">
          <div className="stat-header">
            <div className="stat-icon yellow">⏱️</div>
          </div>
          <div className="stat-value">{summary?.average_days_to_payment?.toFixed(1) ?? 0}</div>
          <div className="stat-label">Avg Days to Payment</div>
        </div>
      </div>

      <div className="detail-grid">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Claims Trend</h3>
            <select
              className="filter-select"
              value={period}
              onChange={(e) => setPeriod(e.target.value as '7d' | '30d' | '90d')}
            >
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="90d">Last 90 Days</option>
            </select>
          </div>
          <div className="card-body">
            {trend && trend.data_points.length > 0 ? (
              <div className="chart-bars">
                {trend.data_points.slice(-14).map((dp, idx) => (
                  <div
                    key={idx}
                    className="chart-bar"
                    style={{ height: `${Math.max(20, (dp.submitted / Math.max(...trend.data_points.map(d => d.submitted || 1))) * 180)}px` }}
                    title={`${dp.date}: ${dp.submitted} submitted`}
                  />
                ))}
              </div>
            ) : (
              <div className="chart-placeholder">
                <span className="text-muted">No trend data available</span>
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Denial Analysis</h3>
          </div>
          <div className="card-body">
            {denialAnalysis && denialAnalysis.by_reason.length > 0 ? (
              <div>
                <div className="detail-row">
                  <span className="detail-label">Total Denials</span>
                  <span className="detail-value">{denialAnalysis.total_denials}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Total Denied Amount</span>
                  <span className="detail-value text-danger">{formatCurrency(denialAnalysis.total_denied_amount)}</span>
                </div>
                <div style={{ marginTop: 16 }}>
                  <div className="detail-section-title">By Reason</div>
                  {denialAnalysis.by_reason.slice(0, 5).map((r, idx) => (
                    <div key={idx} className="detail-row">
                      <span className="detail-label">{r.reason.replace(/_/g, ' ')}</span>
                      <span className="detail-value">{r.count} ({formatPercent(r.percentage)})</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="chart-placeholder">
                <span className="text-muted">No denial data available</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 24 }}>
        <div className="card-header">
          <h3 className="card-title">Outstanding A/R Summary</h3>
        </div>
        <div className="card-body">
          <div className="stats-grid" style={{ marginBottom: 0 }}>
            <div>
              <div className="stat-value">{formatCurrency(summary?.outstanding_ar ?? 0)}</div>
              <div className="stat-label">Total Outstanding</div>
            </div>
            <div>
              <div className="stat-value text-danger">{formatCurrency(summary?.ar_over_90_days ?? 0)}</div>
              <div className="stat-label">Over 90 Days</div>
            </div>
            <div>
              <div className="stat-value">{formatPercent(summary?.denial_rate ?? 0)}</div>
              <div className="stat-label">Denial Rate</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
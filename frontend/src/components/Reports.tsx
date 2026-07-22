import { useState, useEffect } from 'react';
import {
  Download,
  Star,
} from 'lucide-react';
import {
  getReportSummary,
  getAgentPerformance,
  getCategoryDistribution,
  getWeeklyVolume,
} from '../api-client';
import type {
  ReportSummary,
  AgentPerformance,
  CategoryDistribution,
  WeeklyVolume,
} from '../types';

const presetRanges = [
  { label: 'Today', days: 0 },
  { label: 'Last 7 Days', days: 7 },
  { label: 'Last 30 Days', days: 30 },
  { label: 'This Month', days: -1 },
  { label: 'Last 90 Days', days: 90 },
];

export default function Reports() {
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [agentPerf, setAgentPerf] = useState<AgentPerformance[]>([]);
  const [categoryDist, setCategoryDist] = useState<CategoryDistribution[]>([]);
  const [weeklyVolume, setWeeklyVolume] = useState<WeeklyVolume[]>([]);

  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [summaryData, perfData, catData, volumeData] = await Promise.all([
        getReportSummary(startDate, endDate),
        getAgentPerformance(startDate, endDate),
        getCategoryDistribution(),
        getWeeklyVolume(startDate, endDate),
      ]);
      setSummary(summaryData);
      setAgentPerf(perfData);
      setCategoryDist(catData);
      setWeeklyVolume(volumeData);
    } catch (error) {
      console.error('Failed to fetch report data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [startDate, endDate]);

  const applyPreset = (days: number) => {
    const end = new Date();
    const start = new Date();
    
    if (days === -1) {
      // This month
      start.setDate(1);
    } else {
      start.setDate(end.getDate() - days);
    }

    setStartDate(start.toISOString().split('T')[0]);
    setEndDate(end.toISOString().split('T')[0]);
  };

  const exportToCSV = () => {
    const headers = ['Agent', 'Assigned', 'Resolved', 'Avg Resolution (hrs)', 'SLA Met %', 'Rating'];
    const rows = agentPerf.map((a) => [
      a.agent_name,
      a.assigned,
      a.resolved,
      a.avg_resolution_hours,
      a.sla_met_percentage,
      a.rating,
    ]);

    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `report-${startDate}-${endDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const maxCategoryCount = Math.max(...categoryDist.map((c) => c.count), 1);

  if (loading && !summary) {
    return (
      <div className="loading-overlay">
        <span className="spinner" style={{ width: 40, height: 40 }} />
      </div>
    );
  }

  return (
    <div>
      {/* Header with Date Range */}
      <div className="report-header">
        <div className="date-range-picker">
          <span className="text-sm text-secondary">Date Range:</span>
          <input
            type="date"
            className="form-input"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
          <span className="text-sm text-secondary">to</span>
          <input
            type="date"
            className="form-input"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
          <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
            {presetRanges.map((preset) => (
              <button
                key={preset.label}
                className="btn btn-ghost btn-sm"
                onClick={() => applyPreset(preset.days)}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
        <button className="btn btn-secondary" onClick={exportToCSV}>
          <Download size={16} />
          Export CSV
        </button>
      </div>

      {/* KPI Summary */}
      {summary && (
        <div className="report-summary-grid">
          <div className="report-metric">
            <div className="report-metric-value">{summary.total_requests}</div>
            <div className="report-metric-label">Total Requests</div>
          </div>
          <div className="report-metric">
            <div className="report-metric-value">{summary.resolved_rate.toFixed(1)}%</div>
            <div className="report-metric-label">Resolved Rate</div>
          </div>
          <div className="report-metric">
            <div className="report-metric-value">{summary.avg_resolution_hours.toFixed(1)} hrs</div>
            <div className="report-metric-label">Avg Resolution</div>
          </div>
          <div className="report-metric">
            <div className="report-metric-value">{summary.avg_first_response_minutes.toFixed(0)} min</div>
            <div className="report-metric-label">Avg First Response</div>
          </div>
          <div className="report-metric">
            <div className="report-metric-value">{summary.sla_compliance.toFixed(1)}%</div>
            <div className="report-metric-label">SLA Compliance</div>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-6)', marginBottom: 'var(--space-6)' }}>
        {/* Category Distribution */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Requests by Category</h3>
          </div>
          <div className="card-body">
            {categoryDist.map((cat) => (
              <div
                key={cat.category}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--space-3)',
                  marginBottom: 'var(--space-3)',
                }}
              >
                <div style={{ width: 100, flexShrink: 0 }} className="text-sm">
                  {cat.category}
                </div>
                <div
                  style={{
                    flex: 1,
                    height: 24,
                    background: 'var(--color-slate-100)',
                    borderRadius: 'var(--radius-md)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${(cat.count / maxCategoryCount) * 100}%`,
                      height: '100%',
                      background: 'var(--color-primary-500)',
                      borderRadius: 'var(--radius-md)',
                      transition: 'width 0.3s ease',
                    }}
                  />
                </div>
                <div style={{ width: 40, textAlign: 'right' }} className="text-sm font-medium">
                  {cat.count}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Weekly Volume */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Weekly Volume</h3>
          </div>
          <div className="card-body">
            {weeklyVolume.length === 0 ? (
              <div className="text-center text-secondary" style={{ padding: 'var(--space-8)' }}>
                No data for selected period
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '100px repeat(5, 1fr)',
                    gap: 'var(--space-2)',
                    fontSize: 'var(--font-size-xs)',
                    color: 'var(--color-text-tertiary)',
                    textAlign: 'center',
                  }}
                >
                  <div>Week</div>
                  <div>Open</div>
                  <div>Progress</div>
                  <div>Pending</div>
                  <div>Resolved</div>
                  <div>Closed</div>
                </div>
                {weeklyVolume.slice(-8).map((week) => (
                  <div
                    key={week.week_start}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '100px repeat(5, 1fr)',
                      gap: 'var(--space-2)',
                      fontSize: 'var(--font-size-sm)',
                      textAlign: 'center',
                      padding: 'var(--space-2)',
                      background: 'var(--color-surface-secondary)',
                      borderRadius: 'var(--radius-md)',
                    }}
                  >
                    <div>
                      {new Date(week.week_start).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </div>
                    <div style={{ color: 'var(--color-info-600)' }}>{week.open_count}</div>
                    <div style={{ color: 'var(--color-warning-600)' }}>{week.in_progress_count}</div>
                    <div style={{ color: '#b45309' }}>{week.pending_count}</div>
                    <div style={{ color: 'var(--color-success-600)' }}>{week.resolved_count}</div>
                    <div style={{ color: 'var(--color-slate-600)' }}>{week.closed_count}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Agent Performance Table */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Agent Performance</h3>
        </div>
        <div className="table-container" style={{ border: 'none', borderRadius: 0 }}>
          <table className="table">
            <thead>
              <tr>
                <th>Agent</th>
                <th>Assigned</th>
                <th>Resolved</th>
                <th>Avg Resolution Time</th>
                <th>SLA Met</th>
                <th>Rating</th>
              </tr>
            </thead>
            <tbody>
              {agentPerf.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 'var(--space-8)' }}>
                    <div className="text-secondary">No agent data available</div>
                  </td>
                </tr>
              ) : (
                agentPerf.map((agent) => (
                  <tr key={agent.agent_id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                        <div
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: '50%',
                            background: 'var(--color-primary-100)',
                            color: 'var(--color-primary-700)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: 'var(--font-size-sm)',
                            fontWeight: 'var(--font-weight-semibold)',
                          }}
                        >
                          {agent.agent_name
                            .split(' ')
                            .map((n) => n[0])
                            .join('')
                            .toUpperCase()
                            .slice(0, 2)}
                        </div>
                        <span className="font-medium">{agent.agent_name}</span>
                      </div>
                    </td>
                    <td>{agent.assigned}</td>
                    <td>{agent.resolved}</td>
                    <td>{agent.avg_resolution_hours.toFixed(1)} hrs</td>
                    <td>
                      <span
                        style={{
                          color:
                            agent.sla_met_percentage >= 90
                              ? 'var(--color-success-600)'
                              : agent.sla_met_percentage >= 70
                              ? 'var(--color-warning-600)'
                              : 'var(--color-danger-600)',
                        }}
                      >
                        {agent.sla_met_percentage.toFixed(1)}%
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
                        <Star
                          size={14}
                          fill="var(--color-warning-500)"
                          color="var(--color-warning-500)"
                        />
                        {agent.rating.toFixed(1)}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

import { useState, useEffect } from 'react';
import {
  Calendar,
  Download,
  TrendingUp,
  Clock,
  CheckCircle,
  Star,
  RefreshCw,
  BarChart2,
} from 'lucide-react';
import {
  getMonthlyReport,
  getVolumeTrend,
  getCategoryBreakdown,
  getEmployeePerformance,
  getSlaCompliance,
} from '../api-client';
import type {
  MonthlyReport,
  VolumeTrendPoint,
  CategoryBreakdown,
  EmployeePerformance,
  SlaPriorityCompliance,
} from '../types';

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function getCurrentPeriod(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function formatPeriod(period: string): string {
  const [year, month] = period.split('-');
  const date = new Date(parseInt(year), parseInt(month) - 1);
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

function getPastMonths(count: number): string[] {
  const months: string[] = [];
  const now = new Date();
  for (let i = 0; i < count; i++) {
    const date = new Date(now.getFullYear(), now.getMonth() - i);
    months.push(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`);
  }
  return months;
}

export default function Reports() {
  const [period, setPeriod] = useState(getCurrentPeriod());
  const [loading, setLoading] = useState(true);

  const [monthlyReport, setMonthlyReport] = useState<MonthlyReport | null>(null);
  const [volumeTrend, setVolumeTrend] = useState<VolumeTrendPoint[]>([]);
  const [categoryBreakdown, setCategoryBreakdown] = useState<CategoryBreakdown[]>([]);
  const [employeePerformance, setEmployeePerformance] = useState<EmployeePerformance[]>([]);
  const [slaCompliance, setSlaCompliance] = useState<SlaPriorityCompliance[]>([]);

  const availableMonths = getPastMonths(12);

  useEffect(() => {
    loadReportData();
  }, [period]);

  async function loadReportData() {
    setLoading(true);
    try {
      const [monthly, volume, category, performance, sla] = await Promise.all([
        getMonthlyReport(period),
        getVolumeTrend(period),
        getCategoryBreakdown(),
        getEmployeePerformance(),
        getSlaCompliance(),
      ]);

      setMonthlyReport(monthly);
      setVolumeTrend(volume);
      setCategoryBreakdown(category);
      setEmployeePerformance(performance);
      setSlaCompliance(sla);
    } catch (err) {
      console.error('Failed to load report data:', err);
    } finally {
      setLoading(false);
    }
  }

  function handleExport() {
    // In a real app, this would trigger a download
    alert('Export functionality would download the report as PDF/CSV');
  }

  const maxVolume = Math.max(...volumeTrend.map((v) => v.count), 1);

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="page-title">Reports</h1>
            <p className="page-subtitle">
              Performance analytics and compliance metrics
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <Calendar size={18} className="text-gray-500" />
              <select
                className="filter-select"
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
              >
                {availableMonths.map((m) => (
                  <option key={m} value={m}>
                    {formatPeriod(m)}
                  </option>
                ))}
              </select>
            </div>
            <button className="btn btn-secondary" onClick={loadReportData} disabled={loading}>
              <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
              Refresh
            </button>
            <button className="btn btn-primary" onClick={handleExport}>
              <Download size={16} />
              Export
            </button>
          </div>
        </div>
      </div>

      {loading && !monthlyReport ? (
        <div className="loading-container" style={{ height: '60vh' }}>
          <div className="loading-spinner" />
        </div>
      ) : (
        <>
          {/* Monthly KPI Summary */}
          <div className="stats-grid mb-6" style={{ gridTemplateColumns: 'repeat(6, 1fr)' }}>
            <div className="stat-card">
              <div className="stat-card-header">
                <span className="stat-card-title">Total Tickets</span>
              </div>
              <div className="stat-card-value">{monthlyReport?.total_tickets || 0}</div>
            </div>
            <div className="stat-card">
              <div className="stat-card-header">
                <span className="stat-card-title">Resolved</span>
              </div>
              <div className="stat-card-value">{monthlyReport?.resolved_tickets || 0}</div>
            </div>
            <div className="stat-card">
              <div className="stat-card-header">
                <span className="stat-card-title">SLA Met</span>
              </div>
              <div className="stat-card-value" style={{ color: 'var(--color-success-600)' }}>
                {monthlyReport?.sla_met_percent || 0}%
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-card-header">
                <span className="stat-card-title">Avg Resolve Time</span>
              </div>
              <div className="stat-card-value">{monthlyReport?.avg_resolve_time_hours || 0}h</div>
            </div>
            <div className="stat-card">
              <div className="stat-card-header">
                <span className="stat-card-title">Reopened</span>
              </div>
              <div className="stat-card-value">{monthlyReport?.reopened_count || 0}</div>
            </div>
            <div className="stat-card">
              <div className="stat-card-header">
                <span className="stat-card-title">CSAT Score</span>
              </div>
              <div className="stat-card-value">
                <span className="flex items-center gap-1">
                  <Star size={20} color="var(--color-warning-500)" fill="var(--color-warning-500)" />
                  {monthlyReport?.csat_score || 0}
                </span>
              </div>
            </div>
          </div>

          <div className="grid-2 mb-6">
            {/* Volume Trend */}
            <div className="report-chart">
              <div className="flex items-center justify-between mb-4">
                <h3 className="report-chart-title" style={{ marginBottom: 0 }}>
                  <TrendingUp size={18} style={{ display: 'inline', marginRight: 8 }} />
                  Ticket Volume Trend
                </h3>
              </div>
              <div style={{ height: 200, display: 'flex', alignItems: 'flex-end', gap: 2, paddingBottom: 'var(--spacing-6)' }}>
                {volumeTrend.map((point, idx) => (
                  <div
                    key={point.date}
                    style={{
                      flex: 1,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      height: '100%',
                      justifyContent: 'flex-end',
                    }}
                    title={`${point.date}: ${point.count} tickets`}
                  >
                    <div
                      style={{
                        width: '100%',
                        height: `${(point.count / maxVolume) * 100}%`,
                        minHeight: 4,
                        backgroundColor: point.is_spike ? 'var(--color-warning-500)' : 'var(--color-primary-500)',
                        borderRadius: 'var(--radius-sm) var(--radius-sm) 0 0',
                        transition: 'height 0.3s ease',
                      }}
                    />
                    {idx % 5 === 0 && (
                      <span style={{ fontSize: '10px', color: 'var(--color-gray-400)', marginTop: 4 }}>
                        {point.date.split('-')[2]}
                      </span>
                    )}
                  </div>
                ))}
              </div>
              <div className="flex justify-between text-xs text-gray-500">
                <span>Start of {formatPeriod(period)}</span>
                <span>End of {formatPeriod(period)}</span>
              </div>
            </div>

            {/* Category Breakdown */}
            <div className="report-chart">
              <h3 className="report-chart-title">
                <BarChart2 size={18} style={{ display: 'inline', marginRight: 8 }} />
                Tickets by Category
              </h3>
              <div className="bar-chart">
                {categoryBreakdown.slice(0, 6).map((cat) => (
                  <div key={cat.category_id} className="bar-chart-row">
                    <span className="bar-chart-label" style={{ width: 100 }}>
                      {cat.category_name}
                    </span>
                    <div className="bar-chart-track">
                      <div
                        className="bar-chart-fill"
                        style={{
                          width: `${cat.percentage}%`,
                          minWidth: 'fit-content',
                        }}
                      >
                        <span className="bar-chart-value">
                          {cat.count} ({cat.percentage}%)
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid-2 mb-6">
            {/* Employee Performance */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Employee Performance</h3>
              </div>
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Employee</th>
                      <th>Resolved</th>
                      <th>SLA %</th>
                      <th>Avg Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {employeePerformance.slice(0, 8).map((emp) => (
                      <tr key={emp.employee_id}>
                        <td>
                          <div className="flex items-center gap-2">
                            <div className="avatar avatar-sm">
                              {getInitials(emp.employee_name)}
                            </div>
                            <span>{emp.employee_name}</span>
                          </div>
                        </td>
                        <td>
                          <span style={{ fontWeight: 'var(--font-weight-semibold)' }}>
                            {emp.resolved_count}
                          </span>
                        </td>
                        <td>
                          <span
                            style={{
                              color:
                                emp.sla_percent >= 90
                                  ? 'var(--color-success-600)'
                                  : emp.sla_percent >= 70
                                  ? 'var(--color-warning-600)'
                                  : 'var(--color-error-600)',
                              fontWeight: 'var(--font-weight-medium)',
                            }}
                          >
                            {emp.sla_percent}%
                          </span>
                        </td>
                        <td>{emp.avg_resolution_time_hours}h</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* SLA Compliance by Priority */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">SLA Compliance by Priority</h3>
              </div>
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Priority</th>
                      <th>Target</th>
                      <th>Actual Avg</th>
                      <th>Compliance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {slaCompliance.map((sla) => (
                      <tr key={sla.priority}>
                        <td>
                          <span className={`priority-badge priority-${sla.priority}`}>
                            {sla.priority}
                          </span>
                        </td>
                        <td>{sla.target_hours}h</td>
                        <td>{sla.actual_avg_hours}h</td>
                        <td>
                          <div className="flex items-center gap-2">
                            <div
                              style={{
                                width: 60,
                                height: 8,
                                backgroundColor: 'var(--color-gray-200)',
                                borderRadius: 'var(--radius-full)',
                                overflow: 'hidden',
                              }}
                            >
                              <div
                                style={{
                                  width: `${sla.compliance_percent}%`,
                                  height: '100%',
                                  backgroundColor:
                                    sla.compliance_percent >= 90
                                      ? 'var(--color-success-500)'
                                      : sla.compliance_percent >= 70
                                      ? 'var(--color-warning-500)'
                                      : 'var(--color-error-500)',
                                }}
                              />
                            </div>
                            <span
                              style={{
                                fontWeight: 'var(--font-weight-medium)',
                                color:
                                  sla.compliance_percent >= 90
                                    ? 'var(--color-success-600)'
                                    : sla.compliance_percent >= 70
                                    ? 'var(--color-warning-600)'
                                    : 'var(--color-error-600)',
                              }}
                            >
                              {sla.compliance_percent}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Overall SLA Summary */}
              <div className="card-footer">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Overall SLA Compliance</span>
                  <div className="flex items-center gap-2">
                    <CheckCircle size={18} color="var(--color-success-600)" />
                    <span
                      style={{
                        fontSize: 'var(--font-size-lg)',
                        fontWeight: 'var(--font-weight-bold)',
                        color: 'var(--color-success-600)',
                      }}
                    >
                      {monthlyReport?.sla_met_percent || 0}%
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Average Resolution Time Chart */}
          <div className="report-chart">
            <div className="flex items-center justify-between mb-4">
              <h3 className="report-chart-title" style={{ marginBottom: 0 }}>
                <Clock size={18} style={{ display: 'inline', marginRight: 8 }} />
                Average Resolution Time (Weekly Trend)
              </h3>
            </div>
            <div
              style={{
                height: 160,
                background: 'linear-gradient(to bottom, var(--color-primary-50), transparent)',
                borderRadius: 'var(--radius-lg)',
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'space-around',
                padding: 'var(--spacing-4)',
              }}
            >
              {[12, 10, 14, 8, 11, 9, 7].map((hours, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 'var(--spacing-2)',
                  }}
                >
                  <div
                    style={{
                      width: 40,
                      height: `${(hours / 14) * 100}px`,
                      backgroundColor: 'var(--color-primary-500)',
                      borderRadius: 'var(--radius-md)',
                      display: 'flex',
                      alignItems: 'flex-start',
                      justifyContent: 'center',
                      paddingTop: 'var(--spacing-1)',
                    }}
                  >
                    <span
                      style={{
                        fontSize: 'var(--font-size-xs)',
                        fontWeight: 'var(--font-weight-semibold)',
                        color: 'white',
                      }}
                    >
                      {hours}h
                    </span>
                  </div>
                  <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-500)' }}>
                    Week {idx + 1}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

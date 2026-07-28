import { useState, useEffect } from 'react';
import { Download, Calendar, TrendingDown, Star } from 'lucide-react';
import { getReports } from '../api-client';
import type { ReportData } from '../types';

function Reports() {
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(7);
  const [selectedYear, setSelectedYear] = useState(2026);

  useEffect(() => {
    loadReports();
  }, [selectedMonth, selectedYear]);

  const loadReports = async () => {
    try {
      const reportData = await getReports(selectedMonth, selectedYear);
      setData(reportData);
    } catch (error) {
      console.error('Failed to load reports:', error);
    } finally {
      setLoading(false);
    }
  };

  const getAvatarColor = (name: string): string => {
    const colors = ['avatar-purple', 'avatar-green', 'avatar-pink', 'avatar-blue'];
    const index = name.charCodeAt(0) % colors.length;
    return colors[index];
  };

  const getCategoryColor = (index: number): string => {
    const colors = ['#6366F1', '#60A5FA', '#8B5CF6', '#F97316', '#34D399', '#FBBF24'];
    return colors[index % colors.length];
  };

  if (loading) {
    return (
      <>
        <header className="main-header">
          <h1 className="main-header-title">Reports</h1>
        </header>
        <div style={{ padding: 'var(--spacing-2xl)', color: 'var(--color-text-muted)' }}>
          Loading...
        </div>
      </>
    );
  }

  if (!data) {
    return (
      <>
        <header className="main-header">
          <h1 className="main-header-title">Reports</h1>
        </header>
        <div style={{ padding: 'var(--spacing-2xl)', color: 'var(--color-text-muted)' }}>
          Failed to load report data
        </div>
      </>
    );
  }

  const maxCategory = Math.max(...data.category_breakdown.map(c => c.count)) || 1;

  return (
    <>
      <header className="main-header">
        <h1 className="main-header-title">Reports</h1>
        <div className="main-header-actions">
          <div className="month-selector">
            <Calendar className="icon-sm" />
            <select
              value={`${selectedMonth}-${selectedYear}`}
              onChange={(e) => {
                const [m, y] = e.target.value.split('-');
                setSelectedMonth(parseInt(m));
                setSelectedYear(parseInt(y));
              }}
              style={{ border: 'none', background: 'transparent', fontSize: 'var(--font-size-md)' }}
            >
              <option value="7-2026">Jul 2026</option>
              <option value="6-2026">Jun 2026</option>
              <option value="5-2026">May 2026</option>
            </select>
          </div>
          <button className="btn btn-secondary">
            <Download className="icon-sm" />
            Export
          </button>
          <button className="btn btn-primary">
            Schedule report
          </button>
        </div>
      </header>

      <div className="reports-grid">
        {/* KPI Cards */}
        <div className="report-kpis">
          <div className="kpi-card">
            <div className="kpi-card-label">Total this month</div>
            <div className="kpi-card-value" style={{ fontSize: '26px' }}>{data.monthly_summary.total_tickets}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-card-label">Resolved</div>
            <div className="kpi-card-value success" style={{ fontSize: '26px' }}>{data.monthly_summary.resolved}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-card-label">SLA met</div>
            <div className="kpi-card-value primary" style={{ fontSize: '26px' }}>{data.monthly_summary.sla_met_percent}%</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-card-label">Avg resolve time</div>
            <div className="kpi-card-value" style={{ fontSize: '26px' }}>{data.monthly_summary.avg_resolve_time_hours}h</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-card-label">Reopened</div>
            <div className="kpi-card-value" style={{ fontSize: '26px', color: 'var(--color-high)' }}>{data.monthly_summary.reopened}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-card-label">CSAT score</div>
            <div className="kpi-card-value" style={{ fontSize: '26px' }}>{data.monthly_summary.csat_score} ★</div>
          </div>
        </div>

        <div className="dashboard-row">
          {/* Ticket volume chart */}
          <div className="report-card" style={{ gridColumn: 'span 1' }}>
            <div className="report-card-title">Ticket volume — {data.monthly_summary.month} {data.monthly_summary.year}</div>
            <div style={{ fontSize: 'var(--font-size-base)', color: 'var(--color-text-light)', marginBottom: 'var(--spacing-lg)' }}>
              Daily ticket count
            </div>
            <div className="chart-area" style={{ position: 'relative' }}>
              {data.daily_volume.slice(0, 21).map((day) => (
                <div
                  key={day.day}
                  style={{
                    width: '20px',
                    height: `${Math.max(20, (day.count / 20) * 140)}px`,
                    background: day.has_spike ? 'rgba(239, 68, 68, 0.8)' : 'rgba(99, 102, 241, 0.7)',
                    borderRadius: '2px 2px 0 0',
                    position: 'relative',
                  }}
                >
                  {day.has_spike && (
                    <span
                      style={{
                        position: 'absolute',
                        top: '-20px',
                        left: '50%',
                        transform: 'translateX(-50%)',
                        fontSize: '10px',
                        color: 'var(--color-critical)',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      ↑ spike
                    </span>
                  )}
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 'var(--spacing-sm)', fontSize: '9px', color: 'var(--color-text-light)' }}>
              <span>1</span>
              <span>7</span>
              <span>14</span>
              <span>19</span>
              <span>21</span>
            </div>
          </div>

          {/* Category breakdown */}
          <div className="report-card">
            <div className="report-card-title">Tickets by category</div>
            <div className="category-breakdown">
              {data.category_breakdown.map((cat, idx) => (
                <div key={cat.category} className="category-breakdown-row">
                  <span className="category-breakdown-label">{cat.label}</span>
                  <div className="category-breakdown-bar">
                    <div
                      className="category-breakdown-fill"
                      style={{
                        width: `${(cat.count / maxCategory) * 100}%`,
                        background: getCategoryColor(idx),
                      }}
                    />
                  </div>
                  <span className="category-breakdown-count">{cat.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 'var(--spacing-lg)' }}>
          {/* Employee performance */}
          <div className="report-card">
            <div className="report-card-title">Employee performance</div>
            <table className="workload-table" style={{ width: '100%' }}>
              <thead>
                <tr>
                  <th>EMPLOYEE</th>
                  <th>RESOLVED</th>
                  <th>SLA%</th>
                  <th>AVG</th>
                </tr>
              </thead>
              <tbody>
                {data.employee_performance.map((emp) => (
                  <tr key={emp.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-sm)' }}>
                        <div className={`avatar ${getAvatarColor(emp.name)}`}>
                          {emp.initials}
                        </div>
                        <span>{emp.name}</span>
                      </div>
                    </td>
                    <td>
                      <span
                        style={{
                          fontWeight: 'var(--font-weight-bold)',
                          color: emp.resolved >= 30 ? 'var(--color-open)' :
                            emp.resolved >= 20 ? 'var(--color-medium)' : 'var(--color-border)',
                        }}
                      >
                        {emp.resolved}
                      </span>
                    </td>
                    <td style={{ color: emp.sla_percent >= 90 ? 'var(--color-open-text)' : emp.sla_percent >= 80 ? 'var(--color-high-text)' : 'var(--color-text-light)' }}>
                      {emp.sla_percent}%
                    </td>
                    <td>{emp.avg_time_hours}h</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Average resolution time */}
          <div className="report-card">
            <div className="report-card-title">Avg resolution time</div>
            <div style={{ fontSize: 'var(--font-size-base)', color: 'var(--color-text-light)', marginBottom: 'var(--spacing-xl)' }}>
              Hours — weekly trend
            </div>

            {/* Simple line chart representation */}
            <div
              style={{
                height: '180px',
                position: 'relative',
                borderLeft: '1px solid var(--color-border)',
                borderBottom: '1px solid var(--color-border)',
                marginLeft: '30px',
              }}
            >
              {/* Y-axis labels */}
              <span style={{ position: 'absolute', left: '-30px', top: '-5px', fontSize: '10px', color: 'var(--color-text-light)' }}>6h</span>
              <span style={{ position: 'absolute', left: '-30px', top: '40px', fontSize: '10px', color: 'var(--color-text-light)' }}>5h</span>
              <span style={{ position: 'absolute', left: '-30px', top: '85px', fontSize: '10px', color: 'var(--color-text-light)' }}>4h</span>
              <span style={{ position: 'absolute', left: '-30px', top: '130px', fontSize: '10px', color: 'var(--color-text-light)' }}>3h</span>

              {/* Line chart points */}
              {data.weekly_resolution.map((week, idx) => {
                const x = (idx / (data.weekly_resolution.length - 1)) * 280 + 20;
                const y = 180 - ((week.avg_hours - 3) / 3 * 180);
                return (
                  <div
                    key={week.week}
                    style={{
                      position: 'absolute',
                      left: `${x}px`,
                      top: `${y}px`,
                      width: '8px',
                      height: '8px',
                      background: 'var(--color-primary)',
                      borderRadius: '50%',
                      transform: 'translate(-50%, -50%)',
                    }}
                  />
                );
              })}

              {/* X-axis labels */}
              <div style={{ position: 'absolute', bottom: '-25px', left: '0', right: '0', display: 'flex', justifyContent: 'space-between', padding: '0 10px' }}>
                {data.weekly_resolution.map(week => (
                  <span key={week.week} style={{ fontSize: '10px', color: 'var(--color-text-light)' }}>{week.week}</span>
                ))}
              </div>

              {/* Values */}
              <span style={{ position: 'absolute', left: '20px', top: '110px', fontSize: '10px', color: 'var(--color-primary)' }}>4.1h</span>
              <span style={{ position: 'absolute', right: '20px', top: '30px', fontSize: '10px', color: 'var(--color-primary)' }}>3.2h</span>
            </div>

            {/* Improvement indicator */}
            {data.comparison_improvement && (
              <div
                style={{
                  marginTop: 'var(--spacing-xl)',
                  background: 'var(--color-primary-bg)',
                  padding: 'var(--spacing-sm) var(--spacing-md)',
                  borderRadius: 'var(--radius-md)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 'var(--spacing-xs)',
                }}
              >
                <TrendingDown className="icon-sm" style={{ color: 'var(--color-resolved-text)' }} />
                <span style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-resolved-text)' }}>
                  {data.comparison_improvement}% improvement vs Jun 2026
                </span>
              </div>
            )}
          </div>

          {/* SLA compliance */}
          <div className="report-card">
            <div className="report-card-title">SLA compliance</div>
            <table className="sla-table" style={{ width: '100%' }}>
              <thead>
                <tr>
                  <th>PRIORITY</th>
                  <th>TARGET</th>
                  <th>ACTUAL</th>
                </tr>
              </thead>
              <tbody>
                {data.sla_compliance.map((sla) => (
                  <tr
                    key={sla.priority}
                    style={{
                      background: !sla.is_met && sla.priority === 'critical' ? '#FFF1F2' : 'transparent',
                    }}
                  >
                    <td>
                      <span className={`badge badge-${sla.priority}`}>
                        {sla.priority.charAt(0).toUpperCase() + sla.priority.slice(1)}
                      </span>
                    </td>
                    <td>{sla.target_hours}h</td>
                    <td className={sla.is_met ? 'met' : 'not-met'}>
                      {sla.actual_hours}h
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Overall SLA */}
            <div className="overall-stat" style={{ marginTop: 'var(--spacing-lg)' }}>
              <div className="overall-stat-value">{data.overall_sla_percent}%</div>
              <div className="overall-stat-label">Overall SLA compliance</div>
            </div>

            {/* CSAT */}
            <div
              style={{
                marginTop: 'var(--spacing-md)',
                background: '#F0FDF4',
                padding: 'var(--spacing-md)',
                borderRadius: 'var(--radius-md)',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-open-text)' }}>
                Customer satisfaction
              </div>
              <div
                style={{
                  fontSize: '18px',
                  fontWeight: 'var(--font-weight-bold)',
                  color: 'var(--color-open-text)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 'var(--spacing-xs)',
                }}
              >
                {data.csat_score} / 5.0 <Star className="icon-sm" style={{ fill: 'var(--color-open-text)' }} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default Reports;

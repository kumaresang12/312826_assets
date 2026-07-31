import { useState, useEffect } from 'react';
import { Download, Calendar, Star } from 'lucide-react';
import { getMonthlyReport, exportReport } from '../api-client';
import type { MonthlyReport } from '../types';

function getAvatarColor(name: string): string {
  const colors = ['avatar-indigo', 'avatar-green', 'avatar-pink', 'avatar-orange', 'avatar-blue'];
  const index = name.charCodeAt(0) % colors.length;
  return colors[index];
}

function getInitials(name: string): string {
  const parts = name.split(' ');
  if (parts.length >= 2) {
    return parts[0][0] + parts[1][0];
  }
  return name.substring(0, 2).toUpperCase();
}

export default function Reports() {
  const [report, setReport] = useState<MonthlyReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('Jul 2026');

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const data = await getMonthlyReport(period);
        setReport(data);
      } catch (error) {
        console.error('Failed to load report:', error);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [period]);

  const handleExport = async () => {
    try {
      await exportReport(period);
      alert('Report export initiated. Download will start shortly.');
    } catch (error) {
      console.error('Failed to export report:', error);
    }
  };

  if (loading) {
    return (
      <div className="main-content">
        <div className="loading">Loading report...</div>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="main-content">
        <div className="empty-state">
          <p>Failed to load report</p>
        </div>
      </div>
    );
  }

  const maxCategory = Math.max(...report.by_category.map(c => c.count), 1);

  return (
    <div className="main-content">
      {/* Header */}
      <div className="reports-header">
        <h1 className="reports-header-title">Reports</h1>
        <div className="reports-header-actions">
          <select
            className="period-selector"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
          >
            <option value="Jul 2026">Jul 2026</option>
            <option value="Jun 2026">Jun 2026</option>
            <option value="May 2026">May 2026</option>
          </select>
          <button className="btn btn-secondary" onClick={handleExport}>
            <Download size={14} />
            Export ↓
          </button>
          <button className="btn btn-secondary">
            <Calendar size={14} />
            Schedule report
          </button>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="metrics-grid">
        <div className="metric-card">
          <div className="metric-card-label">Total this month</div>
          <div className="metric-card-value">{report.total_tickets}</div>
        </div>
        <div className="metric-card">
          <div className="metric-card-label">Resolved</div>
          <div className="metric-card-value success">{report.resolved}</div>
        </div>
        <div className="metric-card">
          <div className="metric-card-label">SLA met</div>
          <div className="metric-card-value primary">{report.sla_met_percentage}%</div>
        </div>
        <div className="metric-card">
          <div className="metric-card-label">Avg resolve time</div>
          <div className="metric-card-value">{report.avg_resolve_time_hours}h</div>
        </div>
        <div className="metric-card">
          <div className="metric-card-label">Reopened</div>
          <div className="metric-card-value warning">{report.reopened}</div>
        </div>
        <div className="metric-card">
          <div className="metric-card-label">CSAT score</div>
          <div className="metric-card-value">
            {report.csat_score} <Star size={16} fill="var(--color-warning)" stroke="var(--color-warning)" style={{ verticalAlign: 'middle' }} />
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="dashboard-grid">
        {/* Volume Chart */}
        <div className="dashboard-section">
          <h3 className="dashboard-section-title">Ticket volume — {period}</h3>
          <p style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-gray-400)', marginBottom: 'var(--space-3)' }}>
            Daily ticket count
          </p>
          <div style={{ display: 'flex', alignItems: 'flex-end', height: '150px', borderLeft: '1px solid var(--color-gray-200)', paddingLeft: 'var(--space-2)' }}>
            {/* Y-axis labels */}
            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: '100%', marginRight: 'var(--space-2)', color: 'var(--color-gray-400)', fontSize: 'var(--font-size-base)' }}>
              <span>20</span>
              <span>15</span>
              <span>10</span>
              <span>5</span>
            </div>
            <div className="chart-container" style={{ flex: 1 }}>
              {report.volume_by_day.map((day, idx) => (
                <div
                  key={idx}
                  className={`chart-bar ${day.is_spike ? 'spike' : ''}`}
                  style={{ height: `${(day.count / 20) * 100}%` }}
                  title={`Day ${day.date}: ${day.count} tickets${day.is_spike ? ' (spike)' : ''}`}
                />
              ))}
            </div>
          </div>
          <div className="chart-axis">
            <span>1</span>
            <span>7</span>
            <span>14</span>
            <span>19 ↑ spike</span>
            <span>21</span>
          </div>
        </div>

        {/* Category Breakdown */}
        <div className="dashboard-section">
          <h3 className="dashboard-section-title">Tickets by category</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
            {report.by_category.map((cat) => (
              <div key={cat.category} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                <span style={{ width: '100px', fontSize: 'var(--font-size-md)', color: 'var(--color-gray-700)' }}>{cat.category}</span>
                <div style={{ flex: 1, height: '16px', background: 'var(--color-gray-100)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${(cat.count / maxCategory) * 100}%`,
                      height: '100%',
                      background: 'var(--color-primary)',
                      borderRadius: 'var(--radius-sm)',
                    }}
                  />
                </div>
                <span style={{ width: '30px', textAlign: 'right', fontSize: 'var(--font-size-md)', color: 'var(--color-gray-500)' }}>{cat.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Second Row */}
      <div className="dashboard-grid" style={{ marginTop: 'var(--space-4)' }}>
        {/* Employee Performance */}
        <div className="dashboard-section">
          <h3 className="dashboard-section-title">Employee performance</h3>
          <table className="performance-table">
            <thead>
              <tr>
                <th>EMPLOYEE</th>
                <th>RESOLVED</th>
                <th>SLA%</th>
                <th>AVG</th>
              </tr>
            </thead>
            <tbody>
              {report.employee_performance.map((emp) => (
                <tr key={emp.employee_id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                      <div className={`avatar ${getAvatarColor(emp.employee_name)}`}>
                        {getInitials(emp.employee_name)}
                      </div>
                      <span>{emp.employee_name}</span>
                    </div>
                  </td>
                  <td>{emp.resolved}</td>
                  <td>{emp.sla_percent}%</td>
                  <td>{emp.avg_time_hours}h</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Right Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          {/* Avg Resolution Time */}
          <div className="dashboard-section">
            <h3 className="dashboard-section-title">Avg resolution time</h3>
            <p style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-gray-400)', marginBottom: 'var(--space-3)' }}>
              Hours — weekly trend
            </p>
            <div style={{ display: 'flex', alignItems: 'flex-end', height: '100px', gap: 'var(--space-4)', paddingLeft: 'var(--space-4)' }}>
              {report.weekly_avg_resolution.map((week) => (
                <div key={week.week} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <span style={{ fontSize: 'var(--font-size-base)', color: 'var(--color-gray-500)', marginBottom: 'var(--space-1)' }}>
                    {week.hours}h
                  </span>
                  <div
                    style={{
                      width: '100%',
                      height: `${(week.hours / 6) * 80}px`,
                      background: 'var(--color-primary)',
                      borderRadius: 'var(--radius-sm)',
                    }}
                  />
                  <span style={{ fontSize: 'var(--font-size-base)', color: 'var(--color-gray-400)', marginTop: 'var(--space-2)' }}>
                    {week.week}
                  </span>
                </div>
              ))}
            </div>
            <p style={{ fontSize: 'var(--font-size-base)', color: 'var(--color-success)', marginTop: 'var(--space-3)', textAlign: 'center' }}>
              ↓ 22% improvement vs Jun 2026
            </p>
          </div>

          {/* SLA Compliance */}
          <div className="dashboard-section">
            <h3 className="dashboard-section-title">SLA compliance</h3>
            <table className="compliance-table">
              <thead>
                <tr>
                  <th>PRIORITY</th>
                  <th>TARGET</th>
                  <th>ACTUAL</th>
                </tr>
              </thead>
              <tbody>
                {report.sla_compliance.map((sla) => (
                  <tr key={sla.priority}>
                    <td>{sla.priority}</td>
                    <td>{sla.target_hours}h</td>
                    <td className={sla.actual_hours <= sla.target_hours ? 'success' : 'error'}>
                      {sla.actual_hours}h
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ marginTop: 'var(--space-4)', padding: 'var(--space-3)', background: 'var(--color-gray-50)', borderRadius: 'var(--radius-md)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-2)' }}>
                <span style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-gray-500)' }}>Overall SLA compliance</span>
                <span style={{ fontSize: 'var(--font-size-md)', fontWeight: 'var(--font-weight-medium)', color: 'var(--color-gray-900)' }}>
                  {report.overall_sla_compliance}%
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-gray-500)' }}>Customer satisfaction</span>
                <span style={{ fontSize: 'var(--font-size-md)', fontWeight: 'var(--font-weight-medium)', color: 'var(--color-gray-900)' }}>
                  {report.csat_display} ★
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

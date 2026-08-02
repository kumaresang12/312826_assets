import { useState, useEffect } from 'react';
import { Download, Calendar, TrendingDown } from 'lucide-react';
import { getMonthlyReport } from '../api-client';
import type { MonthlyReport } from '../types';

export default function Reports() {
  const [report, setReport] = useState<MonthlyReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState('Jul 2026');

  useEffect(() => {
    getMonthlyReport(selectedMonth).then(data => {
      setReport(data);
      setLoading(false);
    }).catch(() => {
      setLoading(false);
    });
  }, [selectedMonth]);

  if (loading) {
    return (
      <>
        <header className="main-header">
          <h1 className="main-header-title">Reports</h1>
        </header>
        <div className="page-content" style={{ padding: '24px' }}>
          <p>Loading reports...</p>
        </div>
      </>
    );
  }

  if (!report) {
    return (
      <>
        <header className="main-header">
          <h1 className="main-header-title">Reports</h1>
        </header>
        <div className="page-content" style={{ padding: '24px' }}>
          <p className="text-danger">Failed to load report data</p>
        </div>
      </>
    );
  }

  const maxCategoryCount = Math.max(...report.tickets_by_category.map(c => c.count), 1);

  return (
    <>
      <header className="main-header">
        <h1 className="main-header-title">Reports</h1>
        <div className="main-header-actions">
          <select
            className="form-select"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            style={{ width: '140px' }}
          >
            <option value="Jul 2026">Jul 2026</option>
            <option value="Jun 2026">Jun 2026</option>
            <option value="May 2026">May 2026</option>
          </select>
          <button className="btn btn-secondary">
            <Download size={14} />
            Export
          </button>
          <button className="btn btn-ghost">
            <Calendar size={14} />
            Schedule report
          </button>
        </div>
      </header>

      <div className="reports-page">
        {/* KPI Cards */}
        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-label">Total this month</div>
            <div className="kpi-value">{report.total_tickets}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Resolved</div>
            <div className="kpi-value kpi-value-success">{report.resolved}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">SLA met</div>
            <div className="kpi-value kpi-value-primary">{report.sla_met_percent}%</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Avg resolve time</div>
            <div className="kpi-value">{report.avg_resolve_time}h</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Reopened</div>
            <div className="kpi-value kpi-value-warning">{report.reopened}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">CSAT score</div>
            <div className="kpi-value">
              {report.csat_score} <span style={{ color: 'var(--color-warning)' }}>★</span>
            </div>
          </div>
        </div>

        {/* Charts Grid */}
        <div className="reports-grid">
          {/* Ticket Volume Chart */}
          <div className="chart-section">
            <h2 className="chart-title">Ticket volume — {selectedMonth}</h2>
            <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginBottom: '12px' }}>
              Daily ticket count
            </div>
            <div className="chart-placeholder">
              {report.tickets_by_day.map((day, i) => (
                <div 
                  key={day.date}
                  className="chart-bar"
                  style={{ height: `${(day.count / 20) * 100}%` }}
                  title={`${day.date}: ${day.count} tickets`}
                >
                  {i === 3 && (
                    <div style={{ 
                      position: 'absolute', 
                      top: '-20px', 
                      left: '50%', 
                      transform: 'translateX(-50%)',
                      fontSize: '10px',
                      color: 'var(--color-critical)'
                    }}>
                      ↑ spike
                    </div>
                  )}
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px', fontSize: '11px', color: 'var(--color-text-muted)' }}>
              <span>1</span>
              <span>7</span>
              <span>14</span>
              <span>19</span>
              <span>21</span>
            </div>
          </div>

          {/* Tickets by Category */}
          <div className="chart-section">
            <h2 className="chart-title">Tickets by category</h2>
            <div className="bar-chart-horizontal">
              {report.tickets_by_category.map(cat => (
                <div key={cat.category_id} className="bar-row">
                  <span className="bar-label">{cat.category_name}</span>
                  <div className="bar-fill">
                    <div 
                      className="bar-fill-inner"
                      style={{ width: `${(cat.count / maxCategoryCount) * 100}%` }}
                    />
                  </div>
                  <span className="bar-value">{cat.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Employee Performance & Resolution Time */}
        <div className="reports-grid">
          {/* Employee Performance */}
          <div className="chart-section">
            <h2 className="chart-title">Employee performance</h2>
            <table className="table performance-table">
              <thead>
                <tr>
                  <th>EMPLOYEE</th>
                  <th>RESOLVED</th>
                  <th>SLA%</th>
                  <th>AVG</th>
                </tr>
              </thead>
              <tbody>
                {report.employee_performance.map(emp => (
                  <tr key={emp.employee_id}>
                    <td>
                      <div className="ticket-assignee">
                        <span className="avatar avatar-md" style={{ backgroundColor: 'var(--color-primary-light)' }}>
                          {emp.employee_initials}
                        </span>
                        <span>{emp.employee_name}</span>
                      </div>
                    </td>
                    <td>{emp.resolved}</td>
                    <td>
                      <span style={{ color: emp.sla_percent >= 85 ? 'var(--color-success)' : emp.sla_percent >= 75 ? 'var(--color-warning)' : 'var(--color-critical)' }}>
                        {emp.sla_percent}%
                      </span>
                    </td>
                    <td>{emp.avg_time}h</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Avg Resolution Time Trend */}
          <div className="chart-section">
            <h2 className="chart-title">Avg resolution time</h2>
            <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginBottom: '12px' }}>
              Hours — weekly trend
            </div>
            <div className="chart-placeholder" style={{ alignItems: 'center', justifyContent: 'space-around' }}>
              {report.weekly_resolution_trend.map((week) => (
                <div key={week.week} style={{ textAlign: 'center' }}>
                  <div style={{ 
                    width: '40px', 
                    height: `${(week.value / 6) * 100}%`,
                    minHeight: '20px',
                    background: 'var(--color-primary)',
                    borderRadius: '4px 4px 0 0',
                    margin: '0 auto'
                  }} />
                  <div style={{ fontSize: '10px', color: 'var(--color-text-muted)', marginTop: '4px' }}>
                    {week.week}
                  </div>
                </div>
              ))}
            </div>
            <div className="improvement-note" style={{ justifyContent: 'center', marginTop: '16px' }}>
              <TrendingDown size={14} />
              <span>22% improvement vs Jun 2026</span>
            </div>
          </div>
        </div>

        {/* SLA Compliance & CSAT */}
        <div className="reports-grid">
          {/* SLA Compliance */}
          <div className="chart-section sla-compliance-section">
            <h2 className="chart-title">SLA compliance</h2>
            <table className="table">
              <thead>
                <tr>
                  <th>PRIORITY</th>
                  <th>TARGET</th>
                  <th>ACTUAL</th>
                </tr>
              </thead>
              <tbody>
                {report.sla_by_priority.map(sla => (
                  <tr key={sla.priority}>
                    <td>
                      <span className={`badge badge-${sla.priority.toLowerCase()}`}>
                        {sla.priority}
                      </span>
                    </td>
                    <td>{sla.target}</td>
                    <td>
                      <span style={{ color: sla.met ? 'var(--color-success)' : 'var(--color-critical)' }}>
                        {sla.actual}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="compliance-overall">
              <div className="compliance-label">Overall SLA compliance</div>
              <div className="compliance-value">{report.sla_met_percent}%</div>
            </div>
          </div>

          {/* Customer Satisfaction */}
          <div className="chart-section csat-section">
            <h2 className="chart-title">Customer satisfaction</h2>
            <div className="csat-score">
              {report.csat_score} / 5.0 <span className="csat-star">★</span>
            </div>
            <div style={{ marginTop: '16px', color: 'var(--color-text-muted)', fontSize: '13px' }}>
              Based on {report.resolved} resolved tickets
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

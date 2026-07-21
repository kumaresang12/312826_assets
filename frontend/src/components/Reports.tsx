import { useState, useEffect } from 'react';
import { getMonthlyReport } from '../api-client';
import type { ReportData } from '../types';

function Reports() {
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState('2026-07');

  useEffect(() => {
    getMonthlyReport(selectedMonth)
      .then(data => {
        setReportData(data);
        setLoading(false);
      })
      .catch(console.error);
  }, [selectedMonth]);

  const getAvatarClass = (code: string) => {
    const codeMap: Record<string, string> = {
      'JD': 'jd',
      'KP': 'kp',
      'SP': 'sp',
      'RT': 'rt',
      'AN': 'an'
    };
    return codeMap[code] || 'jd';
  };

  const formatMonth = (monthStr: string) => {
    const [year, month] = monthStr.split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1);
    return date.toLocaleString('en-US', { month: 'short', year: 'numeric' });
  };

  if (loading || !reportData) {
    return <div className="p-4">Loading...</div>;
  }

  const maxDailyVolume = Math.max(...reportData.daily_volume.map(d => d.count));
  const maxCategory = Math.max(...reportData.categories.map(c => c.count));
  const maxWeeklyTime = Math.max(...reportData.weekly_resolve_time.map(w => w.avg_hours));

  return (
    <>
      <div className="reports-header">
        <h1 className="page-title">Reports</h1>
        <div className="month-selector">
          <select 
            className="month-select"
            value={selectedMonth}
            onChange={e => setSelectedMonth(e.target.value)}
          >
            <option value="2026-07">Jul 2026</option>
            <option value="2026-06">Jun 2026</option>
            <option value="2026-05">May 2026</option>
          </select>
        </div>
        <div className="report-actions">
          <button className="btn btn-secondary">Export ↓</button>
          <button className="btn btn-outline">Schedule report</button>
        </div>
      </div>

      <div className="reports-grid">
        {/* Summary metrics */}
        <div className="metric-card">
          <span className="metric-label">Total this month</span>
          <span className="metric-value">{reportData.summary.total_tickets}</span>
        </div>
        <div className="metric-card">
          <span className="metric-label">Resolved</span>
          <span className="metric-value" style={{ color: 'var(--color-success)' }}>{reportData.summary.resolved}</span>
        </div>
        <div className="metric-card">
          <span className="metric-label">SLA met</span>
          <span className="metric-value" style={{ color: 'var(--color-primary)' }}>{reportData.summary.sla_met_percent}%</span>
        </div>
        <div className="metric-card">
          <span className="metric-label">Avg resolve time</span>
          <span className="metric-value">{reportData.summary.avg_resolve_time_hours}h</span>
        </div>
        <div className="metric-card">
          <span className="metric-label">Reopened</span>
          <span className="metric-value" style={{ color: 'var(--color-warning)' }}>{reportData.summary.reopened}</span>
        </div>
        <div className="metric-card">
          <span className="metric-label">CSAT score</span>
          <span className="metric-value" style={{ color: 'var(--color-warning)' }}>{reportData.summary.csat_score} ★</span>
        </div>

        {/* Ticket volume chart */}
        <div className="report-section span-3">
          <h3 className="report-section-title">Ticket volume — {formatMonth(selectedMonth)}</h3>
          <div style={{ fontSize: '11px', color: 'var(--color-gray-400)', marginBottom: 'var(--space-2)' }}>Daily ticket count</div>
          <div className="volume-chart">
            {reportData.daily_volume.map((day, index) => (
              <div 
                key={index}
                className="volume-bar"
                style={{ height: `${(day.count / maxDailyVolume) * 100}%`, minHeight: '20px' }}
              >
                <span className="volume-bar-label">{day.date}</span>
                {index === 3 && (
                  <span style={{ 
                    position: 'absolute', 
                    top: '-20px', 
                    left: '50%', 
                    transform: 'translateX(-50%)',
                    fontSize: '10px',
                    color: 'var(--color-error)'
                  }}>↑ spike</span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Tickets by category */}
        <div className="report-section span-3">
          <h3 className="report-section-title">Tickets by category</h3>
          <div className="category-breakdown">
            {reportData.categories.map(cat => (
              <div key={cat.category_name} className="category-row">
                <span className="category-name">{cat.category_name}</span>
                <div className="category-bar">
                  <div 
                    className="category-bar-fill"
                    style={{ width: `${(cat.count / maxCategory) * 100}%` }}
                  />
                </div>
                <span className="category-count">{cat.count}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Employee performance */}
        <div className="report-section span-3">
          <h3 className="report-section-title">Employee performance</h3>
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
              {reportData.employee_performance.map(emp => (
                <tr key={emp.employee_id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                      <div className={`assignee-avatar ${getAvatarClass(emp.employee_code)}`}>
                        {emp.employee_code}
                      </div>
                      <span>{emp.employee_name}</span>
                    </div>
                  </td>
                  <td>{emp.resolved_count}</td>
                  <td>{emp.sla_percent}%</td>
                  <td>{emp.avg_time_hours}h</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Avg resolution time */}
        <div className="report-section span-3">
          <h3 className="report-section-title">Avg resolution time</h3>
          <div style={{ fontSize: '11px', color: 'var(--color-gray-400)', marginBottom: 'var(--space-2)' }}>Hours — weekly trend</div>
          <div className="resolve-time-chart">
            {reportData.weekly_resolve_time.map((week, index) => (
              <div 
                key={index}
                className="resolve-time-bar"
                style={{ height: `${(week.avg_hours / maxWeeklyTime) * 100}%`, minHeight: '20px' }}
              >
                <span className="resolve-time-label">{week.week}</span>
                {index === reportData.weekly_resolve_time.length - 1 && (
                  <span style={{ 
                    position: 'absolute', 
                    top: '-16px', 
                    left: '50%', 
                    transform: 'translateX(-50%)',
                    fontSize: '10px',
                    color: 'var(--color-gray-700)',
                    whiteSpace: 'nowrap'
                  }}>{week.avg_hours}h</span>
                )}
              </div>
            ))}
          </div>
          <div className="improvement-text">
            ↓ {Math.abs(reportData.improvement_vs_last_month)}% improvement vs Jun 2026
          </div>
        </div>

        {/* SLA compliance */}
        <div className="report-section span-3">
          <h3 className="report-section-title">SLA compliance</h3>
          <table className="sla-table">
            <thead>
              <tr>
                <th>PRIORITY</th>
                <th>TARGET</th>
                <th>ACTUAL</th>
              </tr>
            </thead>
            <tbody>
              {reportData.sla_compliance.map(item => (
                <tr key={item.priority}>
                  <td>{item.priority}</td>
                  <td>{item.target_hours}h</td>
                  <td className={item.actual_hours > item.target_hours ? 'over-target' : ''}>
                    {item.actual_hours}h
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="overall-sla">
            <span className="overall-sla-label">Overall SLA compliance</span>
            <span className="overall-sla-value">{reportData.overall_sla_compliance}%</span>
          </div>
        </div>

        {/* Customer satisfaction */}
        <div className="report-section span-3">
          <h3 className="report-section-title">Customer satisfaction</h3>
          <div className="csat-score">
            <span className="csat-value">{reportData.csat_score} / 5.0 ★</span>
          </div>
        </div>
      </div>
    </>
  );
}

export default Reports;

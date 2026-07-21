import { useState, useEffect } from 'react';
import { Download, Calendar } from 'lucide-react';
import {
  getMonthlySummary,
  getDailyVolume,
  getCategoryDistribution,
  getEmployeePerformance,
  getWeeklyResolution,
  getSLACompliance,
} from '../api-client';
import type {
  MonthlySummary,
  DailyVolume,
  CategoryDistribution,
  EmployeePerformance,
  WeeklyResolution,
  SLACompliance,
} from '../types';

export default function Reports() {
  const [period] = useState('Jul 2026');
  const [summary, setSummary] = useState<MonthlySummary | null>(null);
  const [volume, setVolume] = useState<DailyVolume[]>([]);
  const [categories, setCategories] = useState<CategoryDistribution[]>([]);
  const [performance, setPerformance] = useState<EmployeePerformance[]>([]);
  const [resolution, setResolution] = useState<WeeklyResolution[]>([]);
  const [compliance, setCompliance] = useState<SLACompliance[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [period]);

  const loadData = async () => {
    try {
      const [
        summaryData,
        volumeData,
        categoryData,
        performanceData,
        resolutionData,
        complianceData,
      ] = await Promise.all([
        getMonthlySummary(period),
        getDailyVolume(period),
        getCategoryDistribution(),
        getEmployeePerformance(),
        getWeeklyResolution(),
        getSLACompliance(),
      ]);
      setSummary(summaryData);
      setVolume(volumeData);
      setCategories(categoryData);
      setPerformance(performanceData);
      setResolution(resolutionData);
      setCompliance(complianceData);
    } catch (error) {
      console.error('Failed to load reports:', error);
    } finally {
      setLoading(false);
    }
  };

  const maxVolume = Math.max(...volume.map(v => v.count), 1);
  const maxCategory = Math.max(...categories.map(c => c.count), 1);

  const getAvatarClass = (name: string): string => {
    const colors = ['avatar-primary', 'avatar-success', 'avatar-pink'];
    const index = name.charCodeAt(0) % colors.length;
    return `avatar avatar-md ${colors[index]}`;
  };

  const getPriorityLabel = (priority: string) => {
    return priority.charAt(0).toUpperCase() + priority.slice(1);
  };

  const lastWeekResolution = resolution[resolution.length - 1]?.avg_hours || 0;
  const firstWeekResolution = resolution[0]?.avg_hours || 0;
  const improvement = firstWeekResolution > 0 
    ? Math.round(((firstWeekResolution - lastWeekResolution) / firstWeekResolution) * 100)
    : 0;

  if (loading) {
    return <div className="loading">Loading reports...</div>;
  }

  return (
    <>
      <div className="reports-header">
        <h1 className="page-title">Reports</h1>
        <div className="period-selector">
          <Calendar size={14} />
          <span>{period}</span>
          <span>⌄</span>
        </div>
        <div className="reports-actions">
          <button className="btn btn-secondary">
            <Download size={14} />
            Export
          </button>
          <button className="btn btn-secondary">Schedule report</button>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Total this month</div>
          <div className="kpi-value">{summary?.total_tickets || 0}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Resolved</div>
          <div className="kpi-value" style={{ color: 'var(--color-success)' }}>
            {summary?.resolved || 0}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">SLA met</div>
          <div className="kpi-value" style={{ color: 'var(--color-primary)' }}>
            {summary?.sla_met_percent || 0}%
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Avg resolve time</div>
          <div className="kpi-value">{summary?.avg_resolve_time || 0}h</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Reopened</div>
          <div className="kpi-value" style={{ color: 'var(--color-warning)' }}>
            {summary?.reopened || 0}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">CSAT score</div>
          <div className="kpi-value" style={{ color: 'var(--color-warning)' }}>
            {summary?.csat_score || 0} ★
          </div>
        </div>
      </div>

      <div className="reports-grid">
        <div className="chart-container">
          <h3 className="chart-title">Ticket volume — {period}</h3>
          <div className="volume-chart">
            {volume.map((day, i) => (
              <div
                key={i}
                className={`volume-bar ${day.is_spike ? 'spike' : ''}`}
                style={{ height: `${(day.count / maxVolume) * 100}%` }}
                title={`Day ${day.date}: ${day.count} tickets`}
              />
            ))}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 10, color: 'var(--color-gray-400)' }}>
            <span>1</span>
            <span>7</span>
            <span>14</span>
            <span>21</span>
          </div>
        </div>

        <div className="chart-container">
          <h3 className="chart-title">Tickets by category</h3>
          <div className="category-bars">
            {categories.slice(0, 6).map(cat => (
              <div key={cat.category} className="category-bar">
                <span className="category-bar-label">{cat.category}</span>
                <div className="category-bar-track">
                  <div
                    className="category-bar-fill"
                    style={{ width: `${(cat.count / maxCategory) * 100}%` }}
                  />
                </div>
                <span className="category-bar-value">{cat.count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="chart-container">
          <h3 className="chart-title">Employee performance</h3>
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
              {performance.map(emp => (
                <tr key={emp.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className={getAvatarClass(emp.name)}>{emp.initials}</span>
                      <span>{emp.name}</span>
                    </div>
                  </td>
                  <td>{emp.resolved}</td>
                  <td>{emp.sla_percent}%</td>
                  <td>{emp.avg_resolve_time}h</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="chart-container">
          <h3 className="chart-title">Avg resolution time</h3>
          <div style={{ fontSize: 11, color: 'var(--color-gray-400)', marginBottom: 12 }}>
            Hours — weekly trend
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 80 }}>
            {resolution.map((week, i) => (
              <div key={i} style={{ flex: 1, textAlign: 'center' }}>
                <div
                  style={{
                    height: `${(week.avg_hours / 6) * 100}%`,
                    background: 'var(--color-primary)',
                    marginBottom: 4,
                    minHeight: 10,
                  }}
                />
                <div style={{ fontSize: 10, color: 'var(--color-gray-400)' }}>{week.week}</div>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12, fontSize: 11 }}>
            <span>{firstWeekResolution}h</span>
            <span>{lastWeekResolution}h</span>
          </div>
          {improvement > 0 && (
            <div style={{ fontSize: 11, color: 'var(--color-success)', marginTop: 4 }}>
              ↓ {improvement}% improvement vs Jun 2026
            </div>
          )}
        </div>

        <div className="chart-container">
          <h3 className="chart-title">SLA compliance</h3>
          <table className="compliance-table">
            <thead>
              <tr>
                <th>PRIORITY</th>
                <th>TARGET</th>
                <th>ACTUAL</th>
              </tr>
            </thead>
            <tbody>
              {compliance.map(item => (
                <tr key={item.priority}>
                  <td>{getPriorityLabel(item.priority)}</td>
                  <td>{item.target_hours}h</td>
                  <td className={item.actual_hours > item.target_hours ? 'over-target' : 'under-target'}>
                    {item.actual_hours}h
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="overall-compliance">
            <span className="overall-label">Overall SLA compliance</span>
            <span className="overall-value">{summary?.sla_met_percent || 0}%</span>
          </div>
        </div>

        <div className="chart-container">
          <h3 className="chart-title">Customer satisfaction</h3>
          <div className="csat-display">
            <span className="csat-label">CSAT Score</span>
            <span className="csat-value">{summary?.csat_score || 0} / 5.0 ★</span>
          </div>
        </div>
      </div>
    </>
  );
}

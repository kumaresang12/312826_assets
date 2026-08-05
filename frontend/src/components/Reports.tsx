import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Download, Calendar, Star, TrendingDown, TrendingUp } from 'lucide-react';
import type { 
  MonthlyReport,
  TicketVolume,
  TicketsByCategory,
  EmployeePerformance,
  SLACompliance
} from '../types';
import {
  getMonthlyReport,
  getTicketVolume,
  getTicketsByCategoryReport,
  getEmployeePerformance,
  getSLACompliance,
  exportReport
} from '../api-client';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

function getInitials(name: string): string {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

export default function Reports() {
  const now = new Date();
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);
  
  const [report, setReport] = useState<MonthlyReport | null>(null);
  const [ticketVolume, setTicketVolume] = useState<TicketVolume[]>([]);
  const [ticketsByCategory, setTicketsByCategory] = useState<TicketsByCategory[]>([]);
  const [employeePerformance, setEmployeePerformance] = useState<EmployeePerformance[]>([]);
  const [slaCompliance, setSlaCompliance] = useState<SLACompliance[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const [reportData, volumeData, categoryData, performanceData, complianceData] = await Promise.all([
          getMonthlyReport(selectedYear, selectedMonth),
          getTicketVolume(selectedYear, selectedMonth),
          getTicketsByCategoryReport(),
          getEmployeePerformance(selectedYear, selectedMonth),
          getSLACompliance()
        ]);
        
        setReport(reportData);
        setTicketVolume(volumeData);
        setTicketsByCategory(categoryData);
        setEmployeePerformance(performanceData);
        setSlaCompliance(complianceData);
      } catch (error) {
        console.error('Failed to load report data:', error);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [selectedYear, selectedMonth]);

  async function handleExport() {
    setExporting(true);
    try {
      await exportReport('monthly', selectedYear, selectedMonth);
      alert('Report queued for export. You will be notified when it is ready.');
    } catch (error) {
      console.error('Failed to export report:', error);
    } finally {
      setExporting(false);
    }
  }

  // Calculate max values for charts
  const maxVolumeCount = useMemo(() => Math.max(...ticketVolume.map(v => v.count), 1), [ticketVolume]);
  const maxCategoryCount = useMemo(() => Math.max(...ticketsByCategory.map(c => c.count), 1), [ticketsByCategory]);
  
  // Overall SLA compliance
  const overallCompliance = useMemo(() => {
    if (slaCompliance.length === 0) return 0;
    return (slaCompliance.reduce((sum, s) => sum + s.compliance_percent, 0) / slaCompliance.length).toFixed(1);
  }, [slaCompliance]);

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <div className="breadcrumb">
            <Link to="/">Home</Link>
            <span className="breadcrumb-separator">/</span>
            <span>Reports</span>
          </div>
          <h1 className="page-title">Monthly Performance Report</h1>
        </div>
        <div className="page-header-right">
          {/* Month Selector */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <select
              className="form-select"
              value={selectedMonth}
              onChange={e => setSelectedMonth(Number(e.target.value))}
              style={{ width: 'auto' }}
            >
              {MONTHS.map((month, i) => (
                <option key={i} value={i + 1}>{month}</option>
              ))}
            </select>
            <select
              className="form-select"
              value={selectedYear}
              onChange={e => setSelectedYear(Number(e.target.value))}
              style={{ width: 'auto' }}
            >
              {[2024, 2025, 2026].map(year => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </div>
          
          <button 
            className="btn btn-secondary"
            onClick={handleExport}
            disabled={exporting}
          >
            <Download size={16} />
            Export
          </button>
          <button className="btn btn-secondary">
            <Calendar size={16} />
            Schedule report
          </button>
        </div>
      </div>

      <div className="page-content">
        {/* KPI Summary */}
        <div className="metrics-grid" style={{ marginBottom: 'var(--space-6)' }}>
          <div className="metric-card">
            <div className="metric-label">Total this month</div>
            <div className="metric-value">{report?.total_tickets || 0}</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">Resolved</div>
            <div className="metric-value">{report?.resolved_tickets || 0}</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">SLA met</div>
            <div className="metric-value">{report?.sla_met_percent || 0}%</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">Avg resolve time</div>
            <div className="metric-value">{report?.avg_resolve_time_hours || 0}h</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">Reopened</div>
            <div className="metric-value">{report?.reopened_count || 0}</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">CSAT score</div>
            <div className="metric-value" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
              {report?.csat_score || 0}
              <Star size={20} fill="var(--color-warning-500)" color="var(--color-warning-500)" />
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 'var(--space-6)' }}>
          {/* Left Column */}
          <div>
            {/* Ticket Volume Chart */}
            <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
              <div className="card-header">
                <h2 className="card-title">Ticket Volume</h2>
              </div>
              <div className="card-body">
                <div className="line-chart-container">
                  <div style={{ 
                    display: 'flex', 
                    alignItems: 'flex-end', 
                    gap: '2px', 
                    height: '200px',
                    paddingBottom: 'var(--space-6)'
                  }}>
                    {ticketVolume.map((day, i) => {
                      const height = (day.count / maxVolumeCount) * 100;
                      return (
                        <div 
                          key={day.date}
                          style={{ 
                            flex: 1, 
                            display: 'flex', 
                            flexDirection: 'column',
                            alignItems: 'center',
                            position: 'relative'
                          }}
                        >
                          <div
                            style={{
                              width: '100%',
                              maxWidth: '20px',
                              height: `${Math.max(height, 4)}%`,
                              backgroundColor: day.spike ? 'var(--color-warning-500)' : 'var(--color-primary-500)',
                              borderRadius: 'var(--radius-sm) var(--radius-sm) 0 0',
                              transition: 'height var(--transition-normal)'
                            }}
                            title={`${day.date}: ${day.count} tickets${day.spike ? ' (Spike)' : ''}`}
                          />
                          {i % 5 === 0 && (
                            <span style={{ 
                              fontSize: '10px', 
                              color: 'var(--color-text-tertiary)',
                              position: 'absolute',
                              bottom: '-20px',
                              whiteSpace: 'nowrap'
                            }}>
                              {new Date(day.date).getDate()}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
                <div className="chart-legend">
                  <div className="legend-item">
                    <div className="legend-dot" style={{ backgroundColor: 'var(--color-primary-500)' }} />
                    <span>Normal</span>
                  </div>
                  <div className="legend-item">
                    <div className="legend-dot" style={{ backgroundColor: 'var(--color-warning-500)' }} />
                    <span>Spike</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Tickets by Category */}
            <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
              <div className="card-header">
                <h2 className="card-title">Tickets by Category</h2>
              </div>
              <div className="card-body">
                <div className="horizontal-bar-chart">
                  {ticketsByCategory.slice(0, 6).map(cat => (
                    <div key={cat.category_name} className="horizontal-bar-item">
                      <div className="horizontal-bar-label">{cat.category_name}</div>
                      <div className="horizontal-bar-container">
                        <div 
                          className="horizontal-bar"
                          style={{ 
                            width: `${Math.max((cat.count / maxCategoryCount) * 100, 10)}%`,
                            backgroundColor: 'var(--color-primary-500)'
                          }}
                        >
                          {cat.count}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Employee Performance */}
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Employee Performance</h2>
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
                    {employeePerformance.map(emp => (
                      <tr key={emp.employee_id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                            <div className="user-avatar" style={{ width: '28px', height: '28px', fontSize: 'var(--font-size-xs)' }}>
                              {getInitials(emp.employee_name)}
                            </div>
                            <span style={{ fontWeight: 'var(--font-weight-medium)' }}>{emp.employee_name}</span>
                          </div>
                        </td>
                        <td>{emp.resolved_count}</td>
                        <td>
                          <span style={{ 
                            color: emp.sla_met_percent >= 90 
                              ? 'var(--color-success-600)' 
                              : emp.sla_met_percent >= 70 
                                ? 'var(--color-warning-600)' 
                                : 'var(--color-error-600)'
                          }}>
                            {emp.sla_met_percent}%
                          </span>
                        </td>
                        <td>{emp.avg_resolve_time_hours}h</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div>
            {/* Avg Resolution Time Trend */}
            <div className="card" style={{ marginBottom: 'var(--space-4)' }}>
              <div className="card-header">
                <h2 className="card-title">Avg Resolution Time</h2>
              </div>
              <div className="card-body">
                <div style={{ textAlign: 'center', padding: 'var(--space-4)' }}>
                  <div style={{ fontSize: 'var(--font-size-4xl)', fontWeight: 'var(--font-weight-bold)' }}>
                    {report?.avg_resolve_time_hours || 0}h
                  </div>
                  <div style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center', 
                    gap: 'var(--space-1)',
                    color: 'var(--color-success-600)',
                    fontSize: 'var(--font-size-sm)',
                    marginTop: 'var(--space-2)'
                  }}>
                    <TrendingDown size={16} />
                    12% improvement from last month
                  </div>
                </div>
                
                {/* Simple weekly trend */}
                <div style={{ 
                  display: 'flex', 
                  alignItems: 'flex-end', 
                  justifyContent: 'space-around',
                  height: '80px',
                  marginTop: 'var(--space-4)',
                  paddingTop: 'var(--space-4)',
                  borderTop: '1px solid var(--color-border-light)'
                }}>
                  {['W1', 'W2', 'W3', 'W4'].map((week, i) => {
                    const heights = [60, 75, 50, 40];
                    return (
                      <div key={week} style={{ textAlign: 'center' }}>
                        <div 
                          style={{ 
                            width: '40px', 
                            height: `${heights[i]}%`, 
                            backgroundColor: 'var(--color-primary-200)',
                            borderRadius: 'var(--radius-sm)',
                            marginBottom: 'var(--space-2)'
                          }} 
                        />
                        <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)' }}>
                          {week}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* SLA Compliance by Priority */}
            <div className="card" style={{ marginBottom: 'var(--space-4)' }}>
              <div className="card-header">
                <h2 className="card-title">SLA Compliance</h2>
              </div>
              <div className="card-body">
                <div style={{ textAlign: 'center', marginBottom: 'var(--space-4)' }}>
                  <div style={{ fontSize: 'var(--font-size-3xl)', fontWeight: 'var(--font-weight-bold)' }}>
                    {overallCompliance}%
                  </div>
                  <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
                    Overall compliance
                  </div>
                </div>

                <table className="table" style={{ fontSize: 'var(--font-size-sm)' }}>
                  <thead>
                    <tr>
                      <th>Priority</th>
                      <th>Target</th>
                      <th>Actual</th>
                    </tr>
                  </thead>
                  <tbody>
                    {slaCompliance.map(item => (
                      <tr key={item.priority}>
                        <td style={{ fontWeight: 'var(--font-weight-medium)' }}>{item.priority}</td>
                        <td>{item.target_hours}h</td>
                        <td style={{ 
                          color: item.actual_hours <= item.target_hours 
                            ? 'var(--color-success-600)' 
                            : 'var(--color-error-600)'
                        }}>
                          {item.actual_hours}h
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Customer Satisfaction */}
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Customer Satisfaction</h2>
              </div>
              <div className="card-body">
                <div style={{ textAlign: 'center', padding: 'var(--space-4)' }}>
                  <div style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center',
                    gap: 'var(--space-2)',
                    marginBottom: 'var(--space-2)'
                  }}>
                    <span style={{ fontSize: 'var(--font-size-4xl)', fontWeight: 'var(--font-weight-bold)' }}>
                      {report?.csat_score || 0}
                    </span>
                    <span style={{ fontSize: 'var(--font-size-xl)', color: 'var(--color-text-tertiary)' }}>
                      / 5.0
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'center', gap: 'var(--space-1)' }}>
                    {[1, 2, 3, 4, 5].map(star => (
                      <Star 
                        key={star}
                        size={24}
                        fill={star <= Math.round(report?.csat_score || 0) ? 'var(--color-warning-500)' : 'transparent'}
                        color="var(--color-warning-500)"
                      />
                    ))}
                  </div>
                  <div style={{ 
                    marginTop: 'var(--space-4)',
                    padding: 'var(--space-3)',
                    backgroundColor: 'var(--color-success-50)',
                    borderRadius: 'var(--radius-lg)',
                    color: 'var(--color-success-700)',
                    fontSize: 'var(--font-size-sm)'
                  }}>
                    <TrendingUp size={16} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 'var(--space-1)' }} />
                    +0.3 from last month
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

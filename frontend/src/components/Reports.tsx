import { useState, useEffect } from 'react';
import { 
  getMonthlyReport, getCategoryBreakdown, getEmployeePerformance, 
  getSLACompliance 
} from '../api-client';
import type { 
  MonthlyReport, CategoryBreakdown, EmployeePerformance, 
  SLAComplianceByPriority 
} from '../types';

function Reports() {
  const [month, setMonth] = useState(7);
  const [year, setYear] = useState(2026);
  const [report, setReport] = useState<MonthlyReport | null>(null);
  const [categories, setCategories] = useState<CategoryBreakdown[]>([]);
  const [performance, setPerformance] = useState<EmployeePerformance[]>([]);
  const [slaCompliance, setSlaCompliance] = useState<SLAComplianceByPriority[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [month, year]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [reportData, categoryData, perfData, slaData] = await Promise.all([
        getMonthlyReport(month, year),
        getCategoryBreakdown(),
        getEmployeePerformance(),
        getSLACompliance()
      ]);
      setReport(reportData);
      setCategories(categoryData);
      setPerformance(perfData);
      setSlaCompliance(slaData);
    } catch (error) {
      console.error('Failed to load report data:', error);
    } finally {
      setLoading(false);
    }
  };

  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
  ];

  const maxCategoryCount = Math.max(...categories.map(c => c.count), 1);
  
  const categoryColors = ['var(--color-primary)', '#60A5FA', '#8B5CF6', '#F97316', 'var(--color-sla-ok)', 'var(--color-sla-risk)'];

  if (loading) {
    return (
      <div className="page-content">
        <div className="text-center text-muted" style={{ padding: '40px' }}>Loading...</div>
      </div>
    );
  }

  return (
    <>
      <header className="page-header">
        <div className="page-header-left">
          <h1 className="page-title">Reports</h1>
        </div>
        <div className="page-header-right">
          <select 
            className="btn btn-secondary"
            value={`${month}-${year}`}
            onChange={(e) => {
              const [m, y] = e.target.value.split('-');
              setMonth(parseInt(m));
              setYear(parseInt(y));
            }}
            style={{ appearance: 'none', paddingRight: 'var(--spacing-6)' }}
          >
            {months.map((m, i) => (
              <option key={i} value={`${i + 1}-2026`}>{m} 2026</option>
            ))}
          </select>
          <button className="btn btn-secondary">
            Export ↓
          </button>
          <button className="btn btn-primary">
            Schedule report
          </button>
        </div>
      </header>

      <div className="page-content">
        {/* KPI Cards */}
        <div className="flex gap-3 mb-4" style={{ flexWrap: 'wrap' }}>
          <div className="kpi-card" style={{ flex: 1 }}>
            <div className="kpi-label">Total this month</div>
            <div className="kpi-value">{report?.total_tickets || 0}</div>
          </div>
          <div className="kpi-card" style={{ flex: 1 }}>
            <div className="kpi-label">Resolved</div>
            <div className="kpi-value success">{report?.resolved || 0}</div>
          </div>
          <div className="kpi-card" style={{ flex: 1 }}>
            <div className="kpi-label">SLA met</div>
            <div className="kpi-value primary">{report?.sla_met_percent || 0}%</div>
          </div>
          <div className="kpi-card" style={{ flex: 1 }}>
            <div className="kpi-label">Avg resolve time</div>
            <div className="kpi-value">{report?.avg_resolve_time || 0}h</div>
          </div>
          <div className="kpi-card" style={{ flex: 1 }}>
            <div className="kpi-label">Reopened</div>
            <div className="kpi-value" style={{ color: '#F97316' }}>{report?.reopened || 0}</div>
          </div>
          <div className="kpi-card" style={{ flex: 1.2 }}>
            <div className="kpi-label">CSAT score</div>
            <div className="kpi-value">{report?.csat_score || 0} ★</div>
          </div>
        </div>

        <div className="flex gap-4" style={{ marginBottom: 'var(--spacing-4)' }}>
          {/* Ticket Volume Chart */}
          <div className="card" style={{ flex: '1 1 620px' }}>
            <div className="card-header">
              <h3 className="card-title">Ticket volume — {months[month - 1]} {year}</h3>
              <p style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-text-light)', marginTop: '2px' }}>
                Daily ticket count
              </p>
            </div>
            <div className="card-body">
              {/* Simple bar chart visualization */}
              <div style={{ position: 'relative', height: '180px', paddingLeft: '30px' }}>
                {/* Y-axis labels */}
                <div style={{ position: 'absolute', left: 0, top: 0, height: '140px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  {[20, 15, 10, 5].map(v => (
                    <span key={v} style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-light)' }}>{v}</span>
                  ))}
                </div>
                
                {/* Bars */}
                <div className="chart-bar" style={{ marginLeft: '10px' }}>
                  {Array.from({ length: 21 }, (_, i) => {
                    const height = [40, 52, 64, 48, 60, 28, 20, 68, 80, 56, 44, 32, 64, 76, 52, 40, 60, 72, 44, 56, 36][i] || 30;
                    const isSpike = i === 8;
                    const isFaded = i >= 20;
                    return (
                      <div 
                        key={i}
                        className={`chart-bar-item ${isSpike ? 'spike' : ''} ${isFaded ? 'faded' : ''}`}
                        style={{ height: `${height}px` }}
                      />
                    );
                  })}
                </div>
                
                {/* X-axis labels */}
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 'var(--spacing-2)', marginLeft: '10px', paddingRight: '10px' }}>
                  <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-light)' }}>1</span>
                  <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-light)' }}>7</span>
                  <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-light)' }}>14</span>
                  <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-light)' }}>19</span>
                  <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-light)' }}>21</span>
                </div>
                
                {/* Spike label */}
                <div style={{ position: 'absolute', top: '30px', left: '240px', fontSize: 'var(--font-size-sm)', color: 'var(--color-sla-breached)' }}>
                  ↑ spike
                </div>
              </div>
            </div>
          </div>

          {/* Category Breakdown */}
          <div className="card" style={{ flex: '1 1 560px' }}>
            <div className="card-header">
              <h3 className="card-title">Tickets by category</h3>
            </div>
            <div className="card-body">
              <div className="flex flex-col gap-3">
                {categories.map((cat, index) => (
                  <div key={cat.category} className="flex items-center gap-3">
                    <span style={{ width: '90px', fontSize: 'var(--font-size-base)', color: 'var(--color-text-secondary)' }}>
                      {cat.category}
                    </span>
                    <div className="progress-bar" style={{ flex: 1 }}>
                      <div 
                        style={{ 
                          height: '14px', 
                          background: categoryColors[index % categoryColors.length],
                          width: `${(cat.count / maxCategoryCount) * 100}%`,
                          borderRadius: '7px'
                        }} 
                      />
                    </div>
                    <span style={{ fontSize: 'var(--font-size-base)', color: 'var(--color-text-muted)', width: '30px', textAlign: 'right' }}>
                      {cat.count}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="flex gap-4">
          {/* Employee Performance */}
          <div className="card" style={{ flex: '0 0 380px' }}>
            <div className="card-header">
              <h3 className="card-title">Employee performance</h3>
            </div>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>EMPLOYEE</th>
                    <th>RESOLVED</th>
                    <th>SLA%</th>
                    <th>AVG</th>
                  </tr>
                </thead>
                <tbody>
                  {performance.map((emp) => (
                    <tr key={emp.employee_id}>
                      <td>
                        <div className="flex items-center gap-2">
                          <div className="avatar avatar-sm" style={{ background: emp.avatar_color }}>
                            {emp.initials}
                          </div>
                          <span style={{ color: emp.is_on_leave ? 'var(--color-text-light)' : 'var(--color-text-primary)' }}>
                            {emp.employee_name}
                          </span>
                        </div>
                      </td>
                      <td>
                        <span style={{ 
                          fontWeight: 'var(--font-weight-bold)',
                          color: emp.is_on_leave ? '#D1D5DB' : 
                                 emp.resolved >= 40 ? 'var(--color-sla-ok)' : 
                                 emp.resolved >= 30 ? 'var(--color-sla-risk)' : 'var(--color-text-primary)'
                        }}>
                          {emp.resolved}
                        </span>
                      </td>
                      <td style={{ color: emp.is_on_leave ? 'var(--color-text-light)' : emp.sla_percent >= 90 ? 'var(--color-sla-ok-text)' : emp.sla_percent >= 80 ? 'var(--color-sla-risk-text)' : 'var(--color-text-primary)' }}>
                        {emp.sla_percent}%
                      </td>
                      <td style={{ color: emp.is_on_leave ? 'var(--color-text-light)' : 'var(--color-text-primary)' }}>
                        {emp.avg_time}h
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Resolution Time Trend */}
          <div className="card" style={{ flex: '1 1 420px' }}>
            <div className="card-header">
              <h3 className="card-title">Avg resolution time</h3>
              <p style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-text-light)', marginTop: '2px' }}>
                Hours — weekly trend
              </p>
            </div>
            <div className="card-body">
              {/* Line chart visualization */}
              <div style={{ position: 'relative', height: '200px', paddingLeft: '30px', paddingRight: '20px' }}>
                {/* Y-axis labels */}
                <div style={{ position: 'absolute', left: 0, top: '20px', height: '140px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  {['6h', '5h', '4h', '3h'].map(v => (
                    <span key={v} style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-light)' }}>{v}</span>
                  ))}
                </div>
                
                {/* Grid lines */}
                <div style={{ position: 'absolute', left: '40px', right: '20px', top: '20px', height: '140px' }}>
                  {[0, 35, 70, 105].map((top, i) => (
                    <div key={i} style={{ position: 'absolute', top: `${top}px`, left: 0, right: 0, borderBottom: '1px solid var(--color-border-light)' }} />
                  ))}
                </div>
                
                {/* Line chart with SVG */}
                <svg style={{ position: 'absolute', left: '40px', right: '20px', top: '20px', width: 'calc(100% - 60px)', height: '140px' }}>
                  <polyline
                    fill="none"
                    stroke="var(--color-primary)"
                    strokeWidth="2"
                    points="20,100 100,80 180,60 260,48 300,36"
                  />
                  {/* Points */}
                  {[[20, 100], [100, 80], [180, 60], [260, 48], [300, 36]].map(([x, y], i) => (
                    <circle key={i} cx={x} cy={y} r="4" fill="var(--color-primary)" />
                  ))}
                </svg>
                
                {/* Data labels */}
                <div style={{ position: 'absolute', left: '60px', top: '125px', fontSize: 'var(--font-size-sm)', color: 'var(--color-primary)' }}>
                  4.1h
                </div>
                <div style={{ position: 'absolute', right: '40px', top: '50px', fontSize: 'var(--font-size-sm)', color: 'var(--color-primary)' }}>
                  3.2h
                </div>
                
                {/* X-axis labels */}
                <div style={{ position: 'absolute', bottom: '10px', left: '40px', right: '20px', display: 'flex', justifyContent: 'space-between' }}>
                  {['W1', 'W2', 'W3', 'W4'].map(w => (
                    <span key={w} style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-light)' }}>{w}</span>
                  ))}
                </div>
              </div>
              
              {/* Improvement banner */}
              <div className="alert alert-info" style={{ marginTop: 'var(--spacing-4)', textAlign: 'center' }}>
                ↓ 22% improvement vs Jun {year}
              </div>
            </div>
          </div>

          {/* SLA Compliance */}
          <div className="card" style={{ flex: '0 0 364px' }}>
            <div className="card-header">
              <h3 className="card-title">SLA compliance</h3>
            </div>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>PRIORITY</th>
                    <th>TARGET</th>
                    <th>ACTUAL</th>
                  </tr>
                </thead>
                <tbody>
                  {slaCompliance.map((item) => (
                    <tr key={item.priority} style={{ background: !item.is_met ? 'var(--color-sla-breached-bg)' : undefined }}>
                      <td>
                        <span className={`badge badge-${item.priority.toLowerCase()}`}>
                          {item.priority}
                        </span>
                      </td>
                      <td style={{ color: 'var(--color-text-secondary)' }}>{item.target}</td>
                      <td style={{ color: item.is_met ? 'var(--color-sla-ok-text)' : 'var(--color-sla-breached)' }}>
                        {item.actual}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            
            {/* Overall SLA */}
            <div style={{ padding: 'var(--spacing-3)', background: 'var(--color-primary-bg)', margin: 'var(--spacing-3)', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
              <div style={{ fontSize: 'var(--font-size-lg)', fontWeight: 'var(--font-weight-bold)', color: 'var(--color-primary-dark)' }}>
                Overall SLA compliance
              </div>
              <div style={{ fontSize: 'var(--font-size-5xl)', fontWeight: 'var(--font-weight-bold)', color: 'var(--color-primary)' }}>
                {report?.sla_met_percent || 0}%
              </div>
            </div>
            
            {/* CSAT */}
            <div style={{ padding: 'var(--spacing-3)', background: '#F0FDF4', margin: 'var(--spacing-3)', marginTop: 0, borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
              <div style={{ fontSize: 'var(--font-size-base)', color: 'var(--color-sla-ok-text)' }}>
                Customer satisfaction
              </div>
              <div style={{ fontSize: 'var(--font-size-3xl)', fontWeight: 'var(--font-weight-bold)', color: 'var(--color-sla-ok-text)' }}>
                {report?.csat_score || 0} / 5.0 ★
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default Reports;

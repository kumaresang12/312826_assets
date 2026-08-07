import { useState, useEffect } from 'react';
import { get_reports_summary, get_agent_performance, export_reports } from '../api-client';
import type { ReportsSummary, AgentPerformance, DateRange } from '../types';
import { DATE_RANGE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function ReportsPage() {
  const [dateRange, setDateRange] = useState<DateRange>('30d');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [summary, setSummary] = useState<ReportsSummary | null>(null);
  const [agents, setAgents] = useState<AgentPerformance[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const params = dateRange === 'custom' ? { date_range: dateRange, date_from: dateFrom, date_to: dateTo } : { date_range: dateRange };
      const [summaryRes, agentsRes] = await Promise.all([get_reports_summary(params), get_agent_performance(params)]);
      setSummary(summaryRes);
      setAgents(agentsRes.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    if (dateRange !== 'custom') loadData();
  }, [dateRange]);
  const handleApply = () => {
    if (dateRange === 'custom' && dateFrom && dateTo) loadData();
  };
  const handleExport = async () => {
    setExporting(true);
    try {
      const params = dateRange === 'custom' ? { date_range: dateRange, date_from: dateFrom, date_to: dateTo } : { date_range: dateRange };
      const blob = await export_reports(params);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'reports.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setExporting(false);
    }
  };
  const agentColumns: Column<AgentPerformance>[] = [
    { key: 'agent_name', header: 'Agent Name' },
    { key: 'assigned_count', header: 'Assigned' },
    { key: 'resolved_count', header: 'Resolved' },
    { key: 'avg_resolution_time_hours', header: 'Avg. Resolution Time', render: v => `${Number(v).toFixed(1)}h` },
    { key: 'sla_compliance_rate', header: 'SLA Compliance', render: v => `${(Number(v) * 100).toFixed(1)}%` },
    { key: 'customer_rating', header: 'Customer Rating', render: v => v !== null ? `${Number(v).toFixed(1)} ★` : '-' }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Reports</h1>
        <button className="btn btn-secondary" onClick={handleExport} disabled={exporting}>{exporting ? 'Exporting...' : 'Export CSV'}</button>
      </div>
      <div className="filters-bar" style={{ marginBottom: 24 }}>
        <div className="filter-group">
          <label className="filter-label">Date Range</label>
          <select className="filter-input" value={dateRange} onChange={e => setDateRange(e.target.value as DateRange)}>
            {DATE_RANGE_OPTIONS.map(d => <option key={d} value={d}>{d === 'custom' ? 'Custom' : `Last ${d}`}</option>)}
          </select>
        </div>
        {dateRange === 'custom' && (
          <>
            <div className="filter-group">
              <label className="filter-label">From</label>
              <input type="date" className="filter-input" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
            </div>
            <div className="filter-group">
              <label className="filter-label">To</label>
              <input type="date" className="filter-input" value={dateTo} onChange={e => setDateTo(e.target.value)} />
            </div>
            <button className="btn btn-primary btn-sm" onClick={handleApply}>Apply</button>
          </>
        )}
      </div>
      {loading ? (
        <div className="stats-grid">
          {[1,2,3,4].map(i => <div key={i} className="stat-card"><div className="skeleton" style={{ height: 60 }} /></div>)}
        </div>
      ) : summary && (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-label">Total Requests</div>
              <div className="stat-value">{summary.total_requests}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Resolved</div>
              <div className="stat-value">{summary.resolved_requests}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Avg Resolution</div>
              <div className="stat-value">{summary.avg_resolution_time_hours.toFixed(1)}h</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">SLA Compliance</div>
              <div className="stat-value">{(summary.sla_compliance_rate * 100).toFixed(1)}%</div>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 24 }}>
            <div className="card">
              <h3 className="card-title" style={{ marginBottom: 16 }}>Volume by Week</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {summary.volume_by_week.map(item => (
                  <div key={item.week} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span style={{ fontSize: 12, color: 'var(--gray-500)', minWidth: 80 }}>{item.week}</span>
                    <div style={{ flex: 1, height: 20, background: 'var(--gray-200)', borderRadius: 4 }}>
                      <div style={{ width: `${(item.count / Math.max(...summary.volume_by_week.map(v => v.count))) * 100}%`, height: '100%', background: 'var(--primary)', borderRadius: 4 }} />
                    </div>
                    <span style={{ fontSize: 14, fontWeight: 500, minWidth: 40 }}>{item.count}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="card">
              <h3 className="card-title" style={{ marginBottom: 16 }}>Category Breakdown</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {summary.category_breakdown.map(item => (
                  <div key={item.category} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span style={{ fontSize: 12, color: 'var(--gray-500)', minWidth: 100 }}>{item.category.replace('_', ' ')}</span>
                    <div style={{ flex: 1, height: 20, background: 'var(--gray-200)', borderRadius: 4 }}>
                      <div style={{ width: `${(item.count / summary.total_requests) * 100}%`, height: '100%', background: 'var(--success)', borderRadius: 4 }} />
                    </div>
                    <span style={{ fontSize: 14, fontWeight: 500, minWidth: 40 }}>{item.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: 16 }}>Agent Performance</h3>
            <DataTable data={agents} columns={agentColumns} loading={false} />
          </div>
        </>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}
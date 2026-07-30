import { useState, useEffect } from 'react';
import {
  Calendar,
  Download,
  FileText,
  Clock,
  CheckCircle,
  BarChart3,
  TrendingUp,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from 'recharts';
import type { ReportsData } from '../types';
import { getReports } from '../api-client';

const PRIORITY_COLORS: Record<string, string> = {
  critical: '#dc2626',
  high: '#f97316',
  medium: '#eab308',
  low: '#22c55e',
};

const CATEGORY_COLORS = [
  '#3b82f6',
  '#8b5cf6',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#6b7280',
];

type DatePreset = 'today' | '7days' | '30days' | 'quarter' | 'ytd' | 'custom';

export default function Reports() {
  const [data, setData] = useState<ReportsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [datePreset, setDatePreset] = useState<DatePreset>('30days');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [isExporting, setIsExporting] = useState(false);

  const getDateRange = () => {
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    
    switch (datePreset) {
      case 'today':
        return { start_date: today, end_date: today };
      case '7days': {
        const d = new Date(now);
        d.setDate(d.getDate() - 7);
        return { start_date: d.toISOString().split('T')[0], end_date: today };
      }
      case '30days': {
        const d = new Date(now);
        d.setDate(d.getDate() - 30);
        return { start_date: d.toISOString().split('T')[0], end_date: today };
      }
      case 'quarter': {
        const d = new Date(now);
        d.setMonth(d.getMonth() - 3);
        return { start_date: d.toISOString().split('T')[0], end_date: today };
      }
      case 'ytd': {
        const startOfYear = new Date(now.getFullYear(), 0, 1);
        return { start_date: startOfYear.toISOString().split('T')[0], end_date: today };
      }
      case 'custom':
        return { start_date: customStart, end_date: customEnd };
      default:
        return {};
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const dateRange = getDateRange();
        const reportData = await getReports(dateRange);
        setData(reportData);
      } catch (error) {
        console.error('Failed to fetch reports:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [datePreset, customStart, customEnd]);

  const handleExport = async (format: 'csv' | 'pdf') => {
    setIsExporting(true);
    // Simulate export delay
    await new Promise(resolve => setTimeout(resolve, 1500));
    setIsExporting(false);
    
    // In a real app, this would trigger a download
    alert(`Report exported as ${format.toUpperCase()}`);
  };

  if (isLoading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '4rem' }}>
        <div className="spinner" style={{ width: 32, height: 32 }} />
      </div>
    );
  }

  if (!data) {
    return <div>Failed to load reports</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Reports</h1>
        <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
          <div className="dropdown">
            <button className="btn btn-secondary" disabled={isExporting}>
              {isExporting ? (
                <>
                  <div className="spinner" />
                  Exporting...
                </>
              ) : (
                <>
                  <Download size={18} />
                  Export
                </>
              )}
            </button>
          </div>
          <button 
            className="btn btn-ghost" 
            onClick={() => handleExport('csv')}
            disabled={isExporting}
          >
            CSV
          </button>
          <button 
            className="btn btn-ghost" 
            onClick={() => handleExport('pdf')}
            disabled={isExporting}
          >
            PDF
          </button>
        </div>
      </div>

      {/* Date Range Filter */}
      <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
          <Calendar size={20} style={{ color: 'var(--color-gray-500)' }} />
          <span style={{ fontWeight: 500 }}>Date Range:</span>
          
          <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
            {[
              { value: 'today', label: 'Today' },
              { value: '7days', label: 'Last 7 days' },
              { value: '30days', label: 'Last 30 days' },
              { value: 'quarter', label: 'Last Quarter' },
              { value: 'ytd', label: 'Year to Date' },
              { value: 'custom', label: 'Custom' },
            ].map(preset => (
              <button
                key={preset.value}
                className={`btn btn-sm ${datePreset === preset.value ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setDatePreset(preset.value as DatePreset)}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {datePreset === 'custom' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginLeft: 'var(--space-4)' }}>
              <input
                type="date"
                className="form-input"
                style={{ width: 'auto' }}
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
              />
              <span>to</span>
              <input
                type="date"
                className="form-input"
                style={{ width: 'auto' }}
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
              />
            </div>
          )}
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(5, 1fr)' }}>
        <div className="kpi-card">
          <div className="kpi-icon blue">
            <FileText size={24} />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">Total Requests</div>
            <div className="kpi-value">{data.total_requests}</div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon purple">
            <Clock size={24} />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">Avg. Resolution Time</div>
            <div className="kpi-value">{data.avg_resolution_time.toFixed(1)} hrs</div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon orange">
            <TrendingUp size={24} />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">First Response Time</div>
            <div className="kpi-value">{data.first_response_time.toFixed(1)} hrs</div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon green">
            <CheckCircle size={24} />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">SLA Compliance</div>
            <div className="kpi-value">{data.sla_compliance}%</div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon" style={{ background: '#dbeafe', color: '#1d4ed8' }}>
            <BarChart3 size={24} />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">Satisfaction</div>
            <div className="kpi-value">
              {data.agent_performance.length > 0
                ? (data.agent_performance.reduce((sum, a) => sum + a.satisfaction, 0) / data.agent_performance.length).toFixed(1)
                : 'N/A'}
            </div>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="charts-grid">
        {/* Volume by Week */}
        <div className="chart-card">
          <h3 className="chart-card-title">Request Volume by Week</h3>
          <div style={{ height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.volume_by_week}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-gray-200)" />
                <XAxis
                  dataKey="week"
                  tick={{ fill: 'var(--color-gray-500)', fontSize: 12 }}
                  axisLine={{ stroke: 'var(--color-gray-200)' }}
                />
                <YAxis
                  tick={{ fill: 'var(--color-gray-500)', fontSize: 12 }}
                  axisLine={{ stroke: 'var(--color-gray-200)' }}
                />
                <Tooltip />
                <Legend />
                <Bar dataKey="critical" name="Critical" stackId="a" fill={PRIORITY_COLORS.critical} />
                <Bar dataKey="high" name="High" stackId="a" fill={PRIORITY_COLORS.high} />
                <Bar dataKey="medium" name="Medium" stackId="a" fill={PRIORITY_COLORS.medium} />
                <Bar dataKey="low" name="Low" stackId="a" fill={PRIORITY_COLORS.low} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Requests by Category */}
        <div className="chart-card">
          <h3 className="chart-card-title">Requests by Category</h3>
          <div style={{ height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.requests_by_category}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={2}
                  dataKey="value"
                  nameKey="name"
                >
                  {data.requests_by_category.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={CATEGORY_COLORS[index % CATEGORY_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number, name: string) => [`${value} requests`, name]}
                />
                <Legend
                  layout="vertical"
                  align="right"
                  verticalAlign="middle"
                  formatter={(value) => <span style={{ color: 'var(--color-gray-700)' }}>{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Resolution Time Trend */}
        <div className="chart-card" style={{ gridColumn: '1 / -1' }}>
          <h3 className="chart-card-title">Resolution Time Trend</h3>
          <div style={{ height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.resolution_time_trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-gray-200)" />
                <XAxis
                  dataKey="date"
                  tick={{ fill: 'var(--color-gray-500)', fontSize: 12 }}
                  axisLine={{ stroke: 'var(--color-gray-200)' }}
                  tickFormatter={(value) => {
                    const date = new Date(value);
                    return `${date.getMonth() + 1}/${date.getDate()}`;
                  }}
                />
                <YAxis
                  tick={{ fill: 'var(--color-gray-500)', fontSize: 12 }}
                  axisLine={{ stroke: 'var(--color-gray-200)' }}
                  label={{ value: 'Hours', angle: -90, position: 'insideLeft', fill: 'var(--color-gray-500)' }}
                />
                <Tooltip
                  labelFormatter={(value) => new Date(value).toLocaleDateString()}
                  formatter={(value: number) => [`${value.toFixed(1)} hours`, 'Resolution Time']}
                />
                <Line
                  type="monotone"
                  dataKey="hours"
                  name="Avg. Resolution Time"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={{ fill: '#3b82f6', strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Agent Performance Table */}
      <div className="table-container" style={{ marginTop: 'var(--space-6)' }}>
        <div style={{ padding: 'var(--space-4) var(--space-5)', borderBottom: '1px solid var(--color-gray-200)' }}>
          <h3 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 600 }}>Agent Performance</h3>
        </div>
        <table className="table">
          <thead>
            <tr>
              <th>Agent Name</th>
              <th style={{ textAlign: 'right' }}>Assigned</th>
              <th style={{ textAlign: 'right' }}>Resolved</th>
              <th style={{ textAlign: 'right' }}>Avg. Resolution (hrs)</th>
              <th style={{ textAlign: 'right' }}>SLA Compliance</th>
              <th style={{ textAlign: 'right' }}>Satisfaction</th>
            </tr>
          </thead>
          <tbody>
            {data.agent_performance.map(agent => (
              <tr key={agent.agent.id}>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                    <div className="user-avatar" style={{ width: 32, height: 32, fontSize: '12px' }}>
                      {agent.agent.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                    </div>
                    <div>
                      <div style={{ fontWeight: 500 }}>{agent.agent.name}</div>
                      <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-500)' }}>
                        {agent.agent.email}
                      </div>
                    </div>
                  </div>
                </td>
                <td style={{ textAlign: 'right', fontWeight: 500 }}>{agent.assigned}</td>
                <td style={{ textAlign: 'right', fontWeight: 500 }}>{agent.resolved}</td>
                <td style={{ textAlign: 'right' }}>{agent.avg_resolution_hours.toFixed(1)}</td>
                <td style={{ textAlign: 'right' }}>
                  <span
                    className={`badge ${
                      agent.sla_compliance >= 90
                        ? 'badge-sla-on_track'
                        : agent.sla_compliance >= 70
                        ? 'badge-sla-at_risk'
                        : 'badge-sla-breached'
                    }`}
                  >
                    {agent.sla_compliance}%
                  </span>
                </td>
                <td style={{ textAlign: 'right' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '4px' }}>
                    <span style={{ color: '#f59e0b' }}>★</span>
                    {agent.satisfaction.toFixed(1)}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

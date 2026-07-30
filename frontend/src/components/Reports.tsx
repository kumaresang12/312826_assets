import { useState, useEffect } from 'react';
import {
  Calendar,
  Download,
  TrendingUp,
  TrendingDown,
  Clock,
  CheckCircle,
  AlertTriangle,
  FileText,
  Users
} from 'lucide-react';
import { getReportSummary } from '../api-client';
import type { ReportData, AgentPerformance } from '../types';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

type DatePreset = '7d' | '30d' | '90d' | 'ytd';

const DATE_PRESETS: { value: DatePreset; label: string }[] = [
  { value: '7d', label: '7 Days' },
  { value: '30d', label: '30 Days' },
  { value: '90d', label: '90 Days' },
  { value: 'ytd', label: 'YTD' },
];

function getDateRange(preset: DatePreset): { start: string; end: string } {
  const end = new Date();
  let start = new Date();

  switch (preset) {
    case '7d':
      start.setDate(end.getDate() - 7);
      break;
    case '30d':
      start.setDate(end.getDate() - 30);
      break;
    case '90d':
      start.setDate(end.getDate() - 90);
      break;
    case 'ytd':
      start = new Date(end.getFullYear(), 0, 1);
      break;
  }

  return {
    start: start.toISOString().split('T')[0],
    end: end.toISOString().split('T')[0],
  };
}

export default function Reports() {
  const [datePreset, setDatePreset] = useState<DatePreset>('30d');
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [datePreset]);

  async function loadData() {
    setLoading(true);
    try {
      const { start, end } = getDateRange(datePreset);
      const report = await getReportSummary(start, end);
      setReportData(report);
    } catch (error) {
      console.error('Failed to load report data:', error);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="loading-overlay">
        <div className="spinner" />
      </div>
    );
  }

  if (!reportData) {
    return (
      <div className="empty-state">
        <AlertTriangle size={64} />
        <p className="empty-state-title">Failed to load reports</p>
        <button className="btn btn-primary" onClick={loadData}>Retry</button>
      </div>
    );
  }

  // Prepare chart data
  const categoryData = Object.entries(reportData.by_category).map(([name, value]) => ({
    name,
    value,
  }));

  const priorityData = Object.entries(reportData.by_priority).map(([name, value]) => ({
    name: name.charAt(0).toUpperCase() + name.slice(1),
    value,
  }));

  // Mock weekly trend data (in a real app this would come from the API)
  const weeklyTrendData = [
    { week: 'Week 1', created: 45, resolved: 38 },
    { week: 'Week 2', created: 52, resolved: 48 },
    { week: 'Week 3', created: 48, resolved: 52 },
    { week: 'Week 4', created: 61, resolved: 55 },
  ];

  const resolutionTrendData = [
    { period: 'Week 1', avgTime: 24, medianTime: 18 },
    { period: 'Week 2', avgTime: 22, medianTime: 16 },
    { period: 'Week 3', avgTime: 20, medianTime: 15 },
    { period: 'Week 4', avgTime: 18, medianTime: 14 },
  ];

  return (
    <>
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h1 className="page-title">Reports</h1>
            <p className="page-subtitle">Analytics and performance insights</p>
          </div>
          <button className="btn btn-secondary">
            <Download size={18} />
            Export
          </button>
        </div>
      </div>

      {/* Date Range Selector */}
      <div className="reports-header">
        <div className="date-range-picker">
          <Calendar size={20} style={{ color: 'var(--color-text-secondary)' }} />
          <div className="date-presets">
            {DATE_PRESETS.map(preset => (
              <button
                key={preset.value}
                className={`date-preset ${datePreset === preset.value ? 'active' : ''}`}
                onClick={() => setDatePreset(preset.value)}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="kpi-grid">
        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon primary">
              <FileText />
            </div>
          </div>
          <div className="stat-value">{reportData.total_created}</div>
          <div className="stat-label">Total Requests</div>
          <div className="stat-trend up">
            <TrendingUp size={14} />
            <span>+12% from previous period</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon success">
              <CheckCircle />
            </div>
          </div>
          <div className="stat-value">{reportData.total_resolved}</div>
          <div className="stat-label">Resolved</div>
          <div className="stat-trend up">
            <TrendingUp size={14} />
            <span>+8% from previous period</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon warning">
              <Clock />
            </div>
          </div>
          <div className="stat-value">{reportData.avg_resolution_time_hours.toFixed(1)}h</div>
          <div className="stat-label">Avg Resolution Time</div>
          <div className="stat-trend down">
            <TrendingDown size={14} />
            <span>-15% from previous period</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon error">
              <AlertTriangle />
            </div>
          </div>
          <div className="stat-value">{reportData.sla_compliance_rate.toFixed(1)}%</div>
          <div className="stat-label">SLA Compliance</div>
          <div className="stat-trend up">
            <TrendingUp size={14} />
            <span>+3% from previous period</span>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="charts-row">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Request Volume by Week</h3>
          </div>
          <div className="card-body" style={{ height: '300px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyTrendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="week" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="created" name="Created" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="resolved" name="Resolved" fill="#10B981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Category Breakdown</h3>
          </div>
          <div className="card-body" style={{ height: '300px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={2}
                  dataKey="value"
                >
                  {categoryData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Resolution Time Trend */}
      <div className="card" style={{ marginBottom: '24px' }}>
        <div className="card-header">
          <h3 className="card-title">Resolution Time Trend</h3>
        </div>
        <div className="card-body" style={{ height: '300px' }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={resolutionTrendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="period" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} label={{ value: 'Hours', angle: -90, position: 'insideLeft' }} />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="avgTime"
                name="Average Time"
                stroke="#3B82F6"
                strokeWidth={2}
                dot={{ r: 4 }}
              />
              <Line
                type="monotone"
                dataKey="medianTime"
                name="Median Time"
                stroke="#10B981"
                strokeWidth={2}
                dot={{ r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Priority Breakdown */}
      <div className="charts-row">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Requests by Priority</h3>
          </div>
          <div className="card-body" style={{ height: '300px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={priorityData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" tick={{ fontSize: 12 }} />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 12 }} width={80} />
                <Tooltip />
                <Bar dataKey="value" fill="#3B82F6" radius={[0, 4, 4, 0]}>
                  {priorityData.map((entry, index) => {
                    const colors: Record<string, string> = {
                      Low: '#94a3b8',
                      Medium: '#3B82F6',
                      High: '#F59E0B',
                      Critical: '#EF4444',
                    };
                    return <Cell key={`cell-${index}`} fill={colors[entry.name] || COLORS[index]} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Category Statistics</h3>
          </div>
          <div className="card-body">
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Count</th>
                    <th>Percentage</th>
                  </tr>
                </thead>
                <tbody>
                  {categoryData.map((item, index) => (
                    <tr key={item.name}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <div
                            style={{
                              width: 12,
                              height: 12,
                              borderRadius: 4,
                              background: COLORS[index % COLORS.length],
                            }}
                          />
                          {item.name}
                        </div>
                      </td>
                      <td>{item.value}</td>
                      <td>
                        {reportData.total_created > 0
                          ? ((item.value / reportData.total_created) * 100).toFixed(1)
                          : 0}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Agent Performance Table */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">
            <Users size={18} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
            Agent Performance
          </h3>
        </div>
        <div className="card-body">
          {reportData.by_agent.length === 0 ? (
            <div className="empty-state" style={{ padding: '40px' }}>
              <Users size={48} />
              <p className="empty-state-title">No agent data available</p>
              <p className="empty-state-description">Agent performance metrics will appear here once there is activity.</p>
            </div>
          ) : (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Agent</th>
                    <th>Assigned</th>
                    <th>Resolved</th>
                    <th>Avg Resolution Time</th>
                    <th>SLA Compliance</th>
                  </tr>
                </thead>
                <tbody>
                  {reportData.by_agent.map((agent: AgentPerformance) => (
                    <tr key={agent.agent.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <div
                            style={{
                              width: 36,
                              height: 36,
                              borderRadius: '50%',
                              background: 'var(--color-primary-100)',
                              color: 'var(--color-primary-600)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '14px',
                              fontWeight: 600,
                            }}
                          >
                            {agent.agent.first_name[0]}{agent.agent.last_name[0]}
                          </div>
                          <div>
                            <div style={{ fontWeight: 500 }}>
                              {agent.agent.first_name} {agent.agent.last_name}
                            </div>
                            <div style={{ fontSize: '12px', color: 'var(--color-text-tertiary)' }}>
                              {agent.agent.email}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>{agent.assigned}</td>
                      <td>{agent.resolved}</td>
                      <td>{agent.avg_resolution_time_hours.toFixed(1)}h</td>
                      <td>
                        <span
                          className={`badge ${
                            agent.sla_compliance_rate >= 90
                              ? 'badge-success'
                              : agent.sla_compliance_rate >= 75
                              ? 'badge-warning'
                              : 'badge-error'
                          }`}
                        >
                          {agent.sla_compliance_rate.toFixed(1)}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

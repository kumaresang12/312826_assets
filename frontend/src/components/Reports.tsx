import { useState, useEffect } from 'react';
import {
  Ticket,
  CheckCircle,
  Clock,
  TrendingUp,
  Download,
  Calendar,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  getReportSummary,
  getVolumeByWeek,
  getRequestsByCategory,
  getAgentPerformance,
} from '../api-client';
import type { ReportSummary, VolumeByWeek, RequestsByCategory, AgentPerformance } from '../types';

const PRESET_RANGES = [
  { label: 'Today', value: 'today' },
  { label: 'Yesterday', value: 'yesterday' },
  { label: 'Last 7 days', value: '7days' },
  { label: 'Last 30 days', value: '30days' },
  { label: 'This month', value: 'this_month' },
  { label: 'Last month', value: 'last_month' },
  { label: 'This quarter', value: 'this_quarter' },
  { label: 'This year', value: 'this_year' },
  { label: 'Custom', value: 'custom' },
];

const CATEGORY_COLORS = [
  '#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6',
  '#06b6d4', '#ec4899', '#84cc16', '#f97316', '#6366f1',
];

export default function Reports() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Date range
  const [selectedRange, setSelectedRange] = useState('30days');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  
  // Data
  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [volumeByWeek, setVolumeByWeek] = useState<VolumeByWeek[]>([]);
  const [byCategory, setByCategory] = useState<RequestsByCategory[]>([]);
  const [agentPerformance, setAgentPerformance] = useState<AgentPerformance[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      
      try {
        const [summaryData, volumeData, categoryData, performanceData] = await Promise.all([
          getReportSummary(),
          getVolumeByWeek(),
          getRequestsByCategory(),
          getAgentPerformance(),
        ]);
        
        setSummary(summaryData);
        setVolumeByWeek(volumeData);
        setByCategory(categoryData);
        setAgentPerformance(performanceData);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load reports');
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, [selectedRange, customStart, customEnd]);

  const handleExport = (format: 'csv' | 'pdf') => {
    // In a real app, this would trigger a download
    alert(`Export to ${format.toUpperCase()} coming soon!`);
  };

  if (loading) {
    return (
      <div className="loading-overlay">
        <div className="spinner" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="empty-state">
        <p className="text-error">{error}</p>
      </div>
    );
  }

  const pieData = byCategory.map((cat, index) => ({
    name: cat.category_name,
    value: cat.count,
    color: CATEGORY_COLORS[index % CATEGORY_COLORS.length],
  }));

  const volumeChartData = volumeByWeek.map((v) => ({
    week: v.week,
    Requests: v.count,
  }));

  return (
    <div>
      {/* Date Range Filter */}
      <div className="card mb-6">
        <div className="card-body" style={{ padding: 'var(--spacing-4)' }}>
          <div className="flex-between" style={{ flexWrap: 'wrap', gap: 'var(--spacing-3)' }}>
            <div className="flex gap-3" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
              <Calendar size={18} className="text-muted" />
              <select
                className="form-select"
                style={{ width: 'auto' }}
                value={selectedRange}
                onChange={(e) => setSelectedRange(e.target.value)}
              >
                {PRESET_RANGES.map((range) => (
                  <option key={range.value} value={range.value}>
                    {range.label}
                  </option>
                ))}
              </select>
              
              {selectedRange === 'custom' && (
                <>
                  <input
                    type="date"
                    className="form-input"
                    style={{ width: 'auto' }}
                    value={customStart}
                    onChange={(e) => setCustomStart(e.target.value)}
                  />
                  <span className="text-muted">to</span>
                  <input
                    type="date"
                    className="form-input"
                    style={{ width: 'auto' }}
                    value={customEnd}
                    onChange={(e) => setCustomEnd(e.target.value)}
                  />
                </>
              )}
            </div>
            
            <div className="flex gap-2">
              <button className="btn btn-secondary btn-sm" onClick={() => handleExport('csv')}>
                <Download size={14} />
                Export CSV
              </button>
              <button className="btn btn-secondary btn-sm" onClick={() => handleExport('pdf')}>
                <Download size={14} />
                Export PDF
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Summary Cards */}
      {summary && (
        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-icon blue">
              <Ticket size={24} />
            </div>
            <div className="kpi-content">
              <div className="kpi-label">Total Requests</div>
              <div className="kpi-value">{summary.total_requests}</div>
            </div>
          </div>

          <div className="kpi-card">
            <div className="kpi-icon green">
              <TrendingUp size={24} />
            </div>
            <div className="kpi-content">
              <div className="kpi-label">Resolution Rate</div>
              <div className="kpi-value">{summary.resolution_rate}%</div>
            </div>
          </div>

          <div className="kpi-card">
            <div className="kpi-icon yellow">
              <Clock size={24} />
            </div>
            <div className="kpi-content">
              <div className="kpi-label">Avg. First Response</div>
              <div className="kpi-value">{summary.avg_first_response_hours}h</div>
            </div>
          </div>

          <div className="kpi-card">
            <div className="kpi-icon gray">
              <CheckCircle size={24} />
            </div>
            <div className="kpi-content">
              <div className="kpi-label">SLA Compliance</div>
              <div className="kpi-value">{summary.sla_compliance_rate}%</div>
            </div>
          </div>
        </div>
      )}

      {/* Charts */}
      <div className="charts-grid">
        {/* Volume by Week */}
        <div className="chart-container">
          <h3 className="chart-title">Request Volume by Month</h3>
          {volumeChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={volumeChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="week" tick={{ fontSize: 12 }} stroke="#9ca3af" />
                <YAxis tick={{ fontSize: 12 }} stroke="#9ca3af" />
                <Tooltip />
                <Bar dataKey="Requests" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="empty-state" style={{ padding: 'var(--spacing-8)' }}>
              <p className="text-muted">No volume data available</p>
            </div>
          )}
        </div>

        {/* By Category */}
        <div className="chart-container">
          <h3 className="chart-title">Requests by Category</h3>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="empty-state" style={{ padding: 'var(--spacing-8)' }}>
              <p className="text-muted">No category data available</p>
            </div>
          )}
        </div>
      </div>

      {/* Agent Performance Table */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Agent Performance</h3>
        </div>
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Agent Name</th>
                <th className="text-right">Assigned</th>
                <th className="text-right">Resolved</th>
                <th className="text-right">Avg. Resolution Time</th>
                <th className="text-right">SLA Compliance</th>
              </tr>
            </thead>
            <tbody>
              {agentPerformance.length > 0 ? (
                agentPerformance.map((agent) => (
                  <tr key={agent.agent_id}>
                    <td style={{ fontWeight: 500 }}>{agent.agent_name}</td>
                    <td className="text-right">{agent.assigned_count}</td>
                    <td className="text-right">{agent.resolved_count}</td>
                    <td className="text-right">
                      {agent.avg_resolution_hours.toFixed(1)}h
                    </td>
                    <td className="text-right">
                      <span
                        className={`badge ${
                          agent.sla_compliance_percentage >= 90
                            ? 'badge-resolved'
                            : agent.sla_compliance_percentage >= 70
                            ? 'badge-in-progress'
                            : 'badge-priority-critical'
                        }`}
                      >
                        {agent.sla_compliance_percentage.toFixed(1)}%
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="text-center text-muted" style={{ padding: 'var(--spacing-8)' }}>
                    No agent performance data available
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

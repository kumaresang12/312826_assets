import { useState, useEffect } from 'react';
import { RefreshCw, AlertTriangle, Server, Globe, Monitor, Wrench, Clock } from 'lucide-react';
import {
  getDashboardSummary,
  getTicketsByStatus,
  getTicketsByPriority,
  getTopCategories,
  getEmployeeWorkload,
  getSLAHealth,
  getBreachedTickets,
} from '../api-client';
import type {
  DashboardSummary,
  StatusBreakdown,
  PriorityBreakdown,
  CategoryCount,
  EmployeeWorkload,
  SLAHealth,
  BreachedTicket,
} from '../types';

export default function JobDashboard() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [statusData, setStatusData] = useState<StatusBreakdown[]>([]);
  const [priorityData, setPriorityData] = useState<PriorityBreakdown[]>([]);
  const [categories, setCategories] = useState<CategoryCount[]>([]);
  const [workload, setWorkload] = useState<EmployeeWorkload[]>([]);
  const [slaHealth, setSlaHealth] = useState<SLAHealth | null>(null);
  const [breachedTickets, setBreachedTickets] = useState<BreachedTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  
  useEffect(() => {
    loadData();
  }, []);
  
  const loadData = async () => {
    try {
      setLoading(true);
      const [
        summaryData,
        statusResult,
        priorityResult,
        categoriesResult,
        workloadResult,
        slaResult,
        breachedResult,
      ] = await Promise.all([
        getDashboardSummary(),
        getTicketsByStatus(),
        getTicketsByPriority(),
        getTopCategories(),
        getEmployeeWorkload(),
        getSLAHealth(),
        getBreachedTickets(),
      ]);
      
      setSummary(summaryData);
      setStatusData(statusResult);
      setPriorityData(priorityResult);
      setCategories(categoriesResult);
      setWorkload(workloadResult);
      setSlaHealth(slaResult);
      setBreachedTickets(breachedResult);
      setLastUpdated(new Date());
    } catch (error) {
      console.error('Failed to load dashboard:', error);
    } finally {
      setLoading(false);
    }
  };
  
  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'Infrastructure': return <Server size={18} />;
      case 'Network': return <Globe size={18} />;
      case 'Software': return <Monitor size={18} />;
      case 'Hardware': return <Wrench size={18} />;
      default: return <Server size={18} />;
    }
  };
  
  const getAvailabilityBadgeClass = (status: string) => {
    switch (status) {
      case 'Available': return 'badge-availability-available';
      case 'Busy': return 'badge-availability-busy';
      case 'On leave': return 'badge-availability-on-leave';
      default: return '';
    }
  };
  
  const getMaxStatusCount = () => {
    return Math.max(...statusData.map(s => s.count), 1);
  };
  
  if (loading) {
    return (
      <div className="loading-page">
        <div className="loading-spinner" />
      </div>
    );
  }
  
  return (
    <div>
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h1 className="page-title">Job Dashboard</h1>
            <p className="page-subtitle">
              Last updated: {lastUpdated.toLocaleTimeString()}
            </p>
          </div>
          <div className="page-actions">
            <button className="btn btn-secondary" onClick={loadData}>
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>
        </div>
      </div>
      
      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-card-label">Total Tickets</div>
          <div className="kpi-card-value">{summary?.total_tickets || 0}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-card-label">Open</div>
          <div className="kpi-card-value">{summary?.open_count || 0}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-card-label">In Progress</div>
          <div className="kpi-card-value">{summary?.in_progress_count || 0}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-card-label">Resolved Today</div>
          <div className="kpi-card-value success">{summary?.resolved_today || 0}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-card-label">SLA Breached</div>
          <div className="kpi-card-value danger">{summary?.sla_breached || 0}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-card-label">Avg Resolve Time</div>
          <div className="kpi-card-value">{summary?.avg_resolve_time || 0}h</div>
        </div>
      </div>
      
      {/* Dashboard Grid */}
      <div className="dashboard-grid">
        {/* Tickets by Status */}
        <div className="dashboard-card span-6">
          <div className="dashboard-card-header">
            <h3 className="dashboard-card-title">Tickets by Status</h3>
          </div>
          <div className="dashboard-card-body">
            <div className="status-bars">
              {statusData.map((item) => (
                <div key={item.status} className="status-bar-item">
                  <div className="status-bar-label">{item.status}</div>
                  <div className="status-bar-track">
                    <div 
                      className={`status-bar-fill ${item.status.toLowerCase().replace(' ', '-')}`}
                      style={{ width: `${(item.count / getMaxStatusCount()) * 100}%` }}
                    >
                      {item.count > 0 && item.count}
                    </div>
                  </div>
                  <div className="status-bar-count">{item.count}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
        
        {/* Tickets by Priority */}
        <div className="dashboard-card span-6">
          <div className="dashboard-card-header">
            <h3 className="dashboard-card-title">Tickets by Priority</h3>
          </div>
          <div className="dashboard-card-body">
            <div className="priority-list">
              {priorityData.map((item) => (
                <div key={item.priority} className="priority-item">
                  <div className={`priority-dot ${item.priority.toLowerCase()}`} />
                  <div className="priority-label">{item.priority}</div>
                  <div className="priority-count">{item.count}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
        
        {/* Top Categories */}
        <div className="dashboard-card span-4">
          <div className="dashboard-card-header">
            <h3 className="dashboard-card-title">Top Categories</h3>
          </div>
          <div className="dashboard-card-body">
            <div className="category-list">
              {categories.map((item) => (
                <div key={item.category} className="category-item">
                  <div className="category-icon">
                    {getCategoryIcon(item.category)}
                  </div>
                  <div className="category-name">{item.category}</div>
                  <div className="category-count">{item.count}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
        
        {/* SLA Health */}
        <div className="dashboard-card span-4">
          <div className="dashboard-card-header">
            <h3 className="dashboard-card-title">SLA Health</h3>
          </div>
          <div className="dashboard-card-body">
            {slaHealth && (
              <>
                <div className="sla-health-chart">
                  <div 
                    className="sla-health-segment within" 
                    style={{ width: `${slaHealth.within_sla_percent}%` }}
                  />
                  <div 
                    className="sla-health-segment at-risk" 
                    style={{ width: `${slaHealth.at_risk_percent}%` }}
                  />
                  <div 
                    className="sla-health-segment breached" 
                    style={{ width: `${slaHealth.breached_percent}%` }}
                  />
                </div>
                <div className="sla-health-legend">
                  <div className="sla-legend-item">
                    <div className="sla-legend-dot within" />
                    <span className="sla-legend-label">Within SLA</span>
                    <span className="sla-legend-value">{slaHealth.within_sla_percent}%</span>
                  </div>
                  <div className="sla-legend-item">
                    <div className="sla-legend-dot at-risk" />
                    <span className="sla-legend-label">At Risk</span>
                    <span className="sla-legend-value">{slaHealth.at_risk_percent}%</span>
                  </div>
                  <div className="sla-legend-item">
                    <div className="sla-legend-dot breached" />
                    <span className="sla-legend-label">Breached</span>
                    <span className="sla-legend-value">{slaHealth.breached_percent}%</span>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
        
        {/* Breached Tickets */}
        <div className="dashboard-card span-4">
          <div className="dashboard-card-header">
            <h3 className="dashboard-card-title">
              <AlertTriangle size={18} style={{ color: 'var(--color-error-500)', marginRight: '8px' }} />
              Breached Tickets
            </h3>
          </div>
          <div className="dashboard-card-body">
            {breachedTickets.length === 0 ? (
              <p style={{ color: 'var(--text-tertiary)', textAlign: 'center' }}>
                No breached tickets
              </p>
            ) : (
              <div className="breached-list">
                {breachedTickets.slice(0, 5).map((ticket) => (
                  <div key={ticket.id} className="breached-item">
                    <div className="breached-item-icon">
                      <AlertTriangle size={16} />
                    </div>
                    <div className="breached-item-info">
                      <div className="breached-item-title">{ticket.title}</div>
                      <div className="breached-item-meta">
                        {ticket.assignee_name || 'Unassigned'}
                      </div>
                    </div>
                    <div className="breached-item-time">
                      <Clock size={14} style={{ marginRight: '4px' }} />
                      {Math.round(ticket.overdue_hours)}h overdue
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        
        {/* Employee Workload */}
        <div className="dashboard-card span-12">
          <div className="dashboard-card-header">
            <h3 className="dashboard-card-title">Employee Workload</h3>
          </div>
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Open</th>
                  <th>In Progress</th>
                  <th>Resolved</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {workload.map((emp) => (
                  <tr key={emp.id}>
                    <td style={{ fontWeight: 'var(--font-weight-medium)' }}>{emp.name}</td>
                    <td>{emp.open_count}</td>
                    <td>{emp.in_progress_count}</td>
                    <td>{emp.resolved_count}</td>
                    <td>
                      <span className={`badge ${getAvailabilityBadgeClass(emp.status)}`}>
                        {emp.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

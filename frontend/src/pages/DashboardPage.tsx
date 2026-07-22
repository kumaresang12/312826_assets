import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Clock,
  Users,
  Calendar,
  Plus,
  ArrowRight,
  CheckCircle,
  XCircle,
  Clock4,
  Ban,
} from 'lucide-react';
import type {
  User,
  DashboardStats,
  LeaveBalance,
  LeaveRequest,
  EmployeeOnLeave,
} from '../types';
import {
  getDashboardStats,
  getLeaveBalances,
  getLeaveRequests,
  getOnLeaveToday,
} from '../api-client';

interface DashboardPageProps {
  user: User;
}

export function DashboardPage({ user }: DashboardPageProps) {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [balances, setBalances] = useState<LeaveBalance[]>([]);
  const [recentRequests, setRecentRequests] = useState<LeaveRequest[]>([]);
  const [onLeaveToday, setOnLeaveToday] = useState<EmployeeOnLeave[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const currentYear = new Date().getFullYear();

  useEffect(() => {
    loadDashboardData();
  }, [user.id, user.role]);

  const loadDashboardData = async () => {
    setIsLoading(true);
    try {
      const [statsData, balancesData, requestsData, onLeaveTodayData] =
        await Promise.all([
          getDashboardStats(user.id, user.role),
          getLeaveBalances(user.id, currentYear),
          getLeaveRequests({ user_id: user.id }),
          getOnLeaveToday(),
        ]);

      setStats(statsData);
      setBalances(balancesData);
      setRecentRequests(requestsData.slice(0, 5));
      setOnLeaveToday(onLeaveTodayData);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved':
        return <CheckCircle size={16} className="text-success" />;
      case 'rejected':
        return <XCircle size={16} className="text-error" />;
      case 'cancelled':
        return <Ban size={16} className="text-secondary" />;
      default:
        return <Clock4 size={16} className="text-warning" />;
    }
  };

  const formatDateRange = (startDate: string, endDate: string) => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };
    
    if (start.getTime() === end.getTime()) {
      return start.toLocaleDateString('en-US', options);
    }
    return `${start.toLocaleDateString('en-US', options)} - ${end.toLocaleDateString('en-US', options)}`;
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((part) => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const getBalanceColor = (used: number, total: number) => {
    const percentage = (used / total) * 100;
    if (percentage >= 90) return 'danger';
    if (percentage >= 70) return 'warning';
    return '';
  };

  if (isLoading) {
    return (
      <div className="loading-overlay" style={{ position: 'relative', minHeight: '400px' }}>
        <div className="spinner" style={{ width: '40px', height: '40px' }} />
      </div>
    );
  }

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 className="page-title">
            {getGreeting()}, {user.name.split(' ')[0]}! 👋
          </h1>
          <p className="page-subtitle">
            Here&apos;s an overview of your leave status
          </p>
        </div>
        <Link to="/apply-leave" className="btn btn-primary">
          <Plus size={20} />
          Apply for Leave
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-icon blue">
            <BarChart3 size={24} />
          </div>
          <div className="kpi-content">
            <div className="kpi-title">Total Leaves</div>
            <div className="kpi-value">{stats?.total_leaves_this_month || 0}</div>
            <div className="kpi-subtitle">This Month</div>
          </div>
        </div>

        {(user.role === 'manager' || user.role === 'hr_admin') && (
          <div className="kpi-card">
            <div className="kpi-icon orange">
              <Clock size={24} />
            </div>
            <div className="kpi-content">
              <div className="kpi-title">Pending Approvals</div>
              <div className="kpi-value">{stats?.pending_approvals || 0}</div>
              <div className="kpi-subtitle">Requests</div>
            </div>
          </div>
        )}

        <div className="kpi-card">
          <div className="kpi-icon green">
            <Users size={24} />
          </div>
          <div className="kpi-content">
            <div className="kpi-title">On Leave Today</div>
            <div className="kpi-value">{stats?.on_leave_today || 0}</div>
            <div className="kpi-subtitle">Employees</div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon purple">
            <Calendar size={24} />
          </div>
          <div className="kpi-content">
            <div className="kpi-title">Upcoming Leaves</div>
            <div className="kpi-value">{stats?.upcoming_leaves || 0}</div>
            <div className="kpi-subtitle">Next 7 Days</div>
          </div>
        </div>
      </div>

      <div className="grid-2">
        {/* Left Column */}
        <div>
          {/* Leave Balance Summary */}
          <div className="section">
            <div className="section-header">
              <h3 className="section-title">Leave Balance Summary</h3>
            </div>
            <div className="card">
              <div className="card-body">
                <div className="balance-grid">
                  {balances
                    .filter((b) => b.total_entitlement < 999)
                    .slice(0, 4)
                    .map((balance) => (
                      <div key={balance.id} className="balance-card">
                        <div className="balance-header">
                          <span className="balance-title">
                            {balance.leave_type_name}
                          </span>
                          <span className="balance-value">
                            {balance.used}/{balance.total_entitlement}
                          </span>
                        </div>
                        <div className="balance-bar">
                          <div
                            className={`balance-bar-fill ${getBalanceColor(
                              balance.used,
                              balance.total_entitlement
                            )}`}
                            style={{
                              width: `${Math.min(
                                (balance.used / balance.total_entitlement) * 100,
                                100
                              )}%`,
                            }}
                          />
                        </div>
                        <div className="balance-remaining">
                          {balance.remaining} days remaining
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          </div>

          {/* Recent Leave Requests */}
          <div className="section">
            <div className="section-header">
              <h3 className="section-title">Recent Leave Requests</h3>
              <Link to="/my-leaves" className="btn btn-ghost btn-sm">
                View All
                <ArrowRight size={16} />
              </Link>
            </div>
            <div className="card">
              {recentRequests.length === 0 ? (
                <div className="empty-state">
                  <p>No leave requests yet</p>
                </div>
              ) : (
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Type</th>
                        <th>Dates</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentRequests.map((request) => (
                        <tr key={request.id}>
                          <td>{request.leave_type_name}</td>
                          <td>
                            {formatDateRange(request.start_date, request.end_date)}
                          </td>
                          <td>
                            <span className={`badge badge-${request.status}`}>
                              {getStatusIcon(request.status)}
                              {request.status.charAt(0).toUpperCase() +
                                request.status.slice(1)}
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
        </div>

        {/* Right Column - Who's On Leave Today */}
        <div>
          <div className="section">
            <div className="section-header">
              <h3 className="section-title">Who&apos;s On Leave Today</h3>
            </div>
            <div className="on-leave-widget">
              <div className="on-leave-list">
                {onLeaveToday.length === 0 ? (
                  <div className="empty-state" style={{ padding: '40px 20px' }}>
                    <Users size={32} />
                    <p className="mt-4">No one is on leave today</p>
                  </div>
                ) : (
                  onLeaveToday.map((employee) => (
                    <div key={employee.id} className="on-leave-item">
                      <div className="on-leave-avatar">
                        {getInitials(employee.name)}
                      </div>
                      <div className="on-leave-info">
                        <div className="on-leave-name">{employee.name}</div>
                        <div className="on-leave-type">
                          {employee.leave_type} • {employee.department}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
              {onLeaveToday.length > 0 && (
                <div className="on-leave-footer">
                  <Link to="/team-calendar" className="on-leave-link">
                    View All
                    <ArrowRight size={14} />
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

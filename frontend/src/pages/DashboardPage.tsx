import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Users,
  BookOpen,
  CheckCircle,
  XCircle,
  Clock,
  Shield,
  TrendingUp,
  CalendarCheck,
  ArrowRight,
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend,
} from 'recharts';
import type { TeacherDashboard, AdminDashboard, TrendData } from '../types';
import {
  getTeacherDashboard,
  getAdminDashboard,
  getAttendanceTrends,
} from '../api-client';

export default function DashboardPage() {
  const { user } = useAuth();
  const currentRole = user?.current_role || 'teacher';

  if (currentRole === 'admin') {
    return <AdminDashboardView />;
  }
  return <TeacherDashboardView />;
}

function TeacherDashboardView() {
  const [dashboard, setDashboard] = useState<TeacherDashboard | null>(null);
  const [trends, setTrends] = useState<TrendData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [dashRes, trendsRes] = await Promise.all([
          getTeacherDashboard(),
          getAttendanceTrends(7),
        ]);
        setDashboard(dashRes.data);
        setTrends(trendsRes.data);
      } catch (error) {
        console.error('Failed to load dashboard:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="spinner w-8 h-8" />
      </div>
    );
  }

  if (!dashboard) {
    return <div className="text-center text-gray-500">Failed to load dashboard</div>;
  }

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500">{today}</p>
        </div>
        <Link to="/attendance" className="btn btn-primary">
          <CalendarCheck className="w-4 h-4" />
          Mark Attendance
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={Users}
          label="Total Students"
          value={dashboard.total_students}
          bgColor="bg-primary-100"
          iconColor="text-primary-600"
        />
        <StatCard
          icon={BookOpen}
          label="Classes"
          value={dashboard.classes_count}
          bgColor="bg-info-100"
          iconColor="text-info-600"
        />
        <StatCard
          icon={CheckCircle}
          label="Present Today"
          value={dashboard.today_present}
          bgColor="bg-success-100"
          iconColor="text-success-600"
        />
        <StatCard
          icon={TrendingUp}
          label="Attendance Rate"
          value={`${dashboard.attendance_rate}%`}
          bgColor="bg-warning-100"
          iconColor="text-warning-600"
        />
      </div>

      {/* Today's Attendance Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <div className="card-header">
            <h2 className="text-lg font-semibold text-gray-900">Today's Attendance</h2>
          </div>
          <div className="card-body">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-lg bg-success-50">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle className="w-5 h-5 text-success-600" />
                  <span className="text-sm font-medium text-success-700">Present</span>
                </div>
                <p className="text-2xl font-bold text-success-600">{dashboard.today_present}</p>
              </div>
              <div className="p-4 rounded-lg bg-danger-50">
                <div className="flex items-center gap-2 mb-2">
                  <XCircle className="w-5 h-5 text-danger-600" />
                  <span className="text-sm font-medium text-danger-700">Absent</span>
                </div>
                <p className="text-2xl font-bold text-danger-600">{dashboard.today_absent}</p>
              </div>
              <div className="p-4 rounded-lg bg-warning-50">
                <div className="flex items-center gap-2 mb-2">
                  <Clock className="w-5 h-5 text-warning-600" />
                  <span className="text-sm font-medium text-warning-700">Late</span>
                </div>
                <p className="text-2xl font-bold text-warning-600">{dashboard.today_late}</p>
              </div>
              <div className="p-4 rounded-lg bg-info-50">
                <div className="flex items-center gap-2 mb-2">
                  <Shield className="w-5 h-5 text-info-600" />
                  <span className="text-sm font-medium text-info-700">Excused</span>
                </div>
                <p className="text-2xl font-bold text-info-600">{dashboard.today_excused}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Attendance Trend Chart */}
        <div className="card">
          <div className="card-header">
            <h2 className="text-lg font-semibold text-gray-900">Attendance Trend (Last 7 Days)</h2>
          </div>
          <div className="card-body">
            <div className="chart-container">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(value) => new Date(value).toLocaleDateString('en-US', { weekday: 'short' })}
                    stroke="#6B7280"
                    fontSize={12}
                  />
                  <YAxis stroke="#6B7280" fontSize={12} />
                  <Tooltip
                    contentStyle={{ borderRadius: '8px', border: '1px solid #E5E7EB' }}
                    labelFormatter={(value) => new Date(value).toLocaleDateString()}
                  />
                  <Line
                    type="monotone"
                    dataKey="rate"
                    stroke="#3B82F6"
                    strokeWidth={2}
                    dot={{ fill: '#3B82F6', strokeWidth: 2 }}
                    name="Attendance Rate (%)"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="card">
        <div className="card-header flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">Recent Activity</h2>
          <Link to="/attendance" className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1">
            View All <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="card-body p-0">
          {dashboard.recent_activity.length === 0 ? (
            <div className="empty-state py-8">
              <p>No recent activity</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {dashboard.recent_activity.map((activity) => (
                <div key={activity.id} className="flex items-center gap-4 px-6 py-3">
                  <div className="avatar avatar-sm">
                    {activity.student_name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{activity.student_name}</p>
                    <p className="text-xs text-gray-500">{new Date(activity.date).toLocaleDateString()}</p>
                  </div>
                  <span className={`badge badge-${activity.status}`}>{activity.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function AdminDashboardView() {
  const [dashboard, setDashboard] = useState<AdminDashboard | null>(null);
  const [trends, setTrends] = useState<TrendData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [dashRes, trendsRes] = await Promise.all([
          getAdminDashboard(),
          getAttendanceTrends(14),
        ]);
        setDashboard(dashRes.data);
        setTrends(trendsRes.data);
      } catch (error) {
        console.error('Failed to load dashboard:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="spinner w-8 h-8" />
      </div>
    );
  }

  if (!dashboard) {
    return <div className="text-center text-gray-500">Failed to load dashboard</div>;
  }

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-gray-500">{today}</p>
        </div>
        <Link to="/reports" className="btn btn-primary">
          <BarChart3 className="w-4 h-4" />
          View Reports
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={Users}
          label="Total Students"
          value={dashboard.total_students}
          bgColor="bg-primary-100"
          iconColor="text-primary-600"
        />
        <StatCard
          icon={Users}
          label="Total Teachers"
          value={dashboard.total_teachers}
          bgColor="bg-info-100"
          iconColor="text-info-600"
        />
        <StatCard
          icon={BookOpen}
          label="Total Classes"
          value={dashboard.total_classes}
          bgColor="bg-success-100"
          iconColor="text-success-600"
        />
        <StatCard
          icon={TrendingUp}
          label="Attendance Rate"
          value={`${dashboard.attendance_rate}%`}
          bgColor="bg-warning-100"
          iconColor="text-warning-600"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Attendance Trend */}
        <div className="card">
          <div className="card-header">
            <h2 className="text-lg font-semibold text-gray-900">Attendance Trend (Last 14 Days)</h2>
          </div>
          <div className="card-body">
            <div className="chart-container">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(value) => new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    stroke="#6B7280"
                    fontSize={12}
                  />
                  <YAxis stroke="#6B7280" fontSize={12} />
                  <Tooltip
                    contentStyle={{ borderRadius: '8px', border: '1px solid #E5E7EB' }}
                    labelFormatter={(value) => new Date(value).toLocaleDateString()}
                  />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="present"
                    stroke="#22C55E"
                    strokeWidth={2}
                    name="Present"
                  />
                  <Line
                    type="monotone"
                    dataKey="absent"
                    stroke="#EF4444"
                    strokeWidth={2}
                    name="Absent"
                  />
                  <Line
                    type="monotone"
                    dataKey="late"
                    stroke="#F59E0B"
                    strokeWidth={2}
                    name="Late"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Class Comparison */}
        <div className="card">
          <div className="card-header">
            <h2 className="text-lg font-semibold text-gray-900">Attendance by Class (Today)</h2>
          </div>
          <div className="card-body">
            <div className="chart-container">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dashboard.class_attendance}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis
                    dataKey="class_name"
                    stroke="#6B7280"
                    fontSize={12}
                    tickFormatter={(value) => value.length > 12 ? value.substring(0, 12) + '...' : value}
                  />
                  <YAxis stroke="#6B7280" fontSize={12} />
                  <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #E5E7EB' }} />
                  <Legend />
                  <Bar dataKey="present" fill="#22C55E" name="Present" />
                  <Bar dataKey="absent" fill="#EF4444" name="Absent" />
                  <Bar dataKey="late" fill="#F59E0B" name="Late" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Today's Summary */}
      <div className="card">
        <div className="card-header">
          <h2 className="text-lg font-semibold text-gray-900">Today's Summary by Class</h2>
        </div>
        <div className="card-body p-0">
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Class</th>
                  <th className="text-center">Present</th>
                  <th className="text-center">Absent</th>
                  <th className="text-center">Late</th>
                  <th className="text-center">Excused</th>
                  <th className="text-right">Rate</th>
                </tr>
              </thead>
              <tbody>
                {dashboard.class_attendance.map((cls) => (
                  <tr key={cls.class_id}>
                    <td className="font-medium">{cls.class_name}</td>
                    <td className="text-center">
                      <span className="badge badge-present">{cls.present}</span>
                    </td>
                    <td className="text-center">
                      <span className="badge badge-absent">{cls.absent}</span>
                    </td>
                    <td className="text-center">
                      <span className="badge badge-late">{cls.late}</span>
                    </td>
                    <td className="text-center">
                      <span className="badge badge-excused">{cls.excused}</span>
                    </td>
                    <td className="text-right font-medium">{cls.rate}%</td>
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

function StatCard({
  icon: Icon,
  label,
  value,
  bgColor,
  iconColor,
}: {
  icon: typeof Users;
  label: string;
  value: string | number;
  bgColor: string;
  iconColor: string;
}) {
  return (
    <div className="stat-card">
      <div className={`stat-card-icon ${bgColor}`}>
        <Icon className={`w-6 h-6 ${iconColor}`} />
      </div>
      <div className="stat-card-value">{value}</div>
      <div className="stat-card-label">{label}</div>
    </div>
  );
}

import { BarChart3 } from 'lucide-react';

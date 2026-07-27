import { useState, useEffect } from 'react';
import {
  BarChart3,
  Calendar,
  Download,
  TrendingUp,
  Users,
  AlertTriangle,
  Building2,
  ArrowUpDown,
} from 'lucide-react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import type {
  CurrentUser,
  Department,
  CourseWithDepartment,
  AnalyticsSummary,
  AttendanceTrendPoint,
  DepartmentComparison,
  LowAttendanceStudent,
  DailyAttendanceReport,
} from '../types';
import * as api from '../api-client';

interface ReportsAnalyticsPageProps {
  currentUser: CurrentUser | null;
}

const CHART_COLORS = ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

export default function ReportsAnalyticsPage({ currentUser }: ReportsAnalyticsPageProps) {
  // Filter state
  const [fromDate, setFromDate] = useState<string>(() => {
    const date = new Date();
    date.setDate(date.getDate() - 14);
    return date.toISOString().split('T')[0];
  });
  const [toDate, setToDate] = useState<string>(() => {
    return new Date().toISOString().split('T')[0];
  });
  const [selectedDepartment, setSelectedDepartment] = useState<string>('');
  const [selectedCourse, setSelectedCourse] = useState<string>('');
  const [threshold, setThreshold] = useState<number>(75);

  // Data state
  const [departments, setDepartments] = useState<Department[]>([]);
  const [courses, setCourses] = useState<CourseWithDepartment[]>([]);
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [trend, setTrend] = useState<AttendanceTrendPoint[]>([]);
  const [departmentComparison, setDepartmentComparison] = useState<DepartmentComparison[]>([]);
  const [lowAttendance, setLowAttendance] = useState<LowAttendanceStudent[]>([]);
  const [dailyReport, setDailyReport] = useState<DailyAttendanceReport[]>([]);

  // UI state
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'lowAttendance' | 'daily'>('overview');
  const [sortField, setSortField] = useState<string>('attendance_percentage');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  // Load departments and courses
  useEffect(() => {
    async function loadFilters() {
      try {
        const [deptRes, courseRes] = await Promise.all([
          api.getDepartments(),
          api.getCourses({
            user_id:
              currentUser?.role === 'faculty' ? currentUser.user_id : undefined,
          }),
        ]);
        setDepartments(deptRes.departments);
        setCourses(courseRes.courses);
      } catch (err) {
        console.error('Failed to load filters:', err);
      }
    }
    loadFilters();
  }, [currentUser]);

  // Load data when filters change
  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const params = {
          from_date: fromDate,
          to_date: toDate,
          department_id: selectedDepartment || undefined,
          course_id: selectedCourse || undefined,
          threshold,
        };

        const [summaryRes, trendRes, comparisonRes, lowAttRes, dailyRes] =
          await Promise.all([
            api.getAnalyticsSummary(params),
            api.getAttendanceTrend({
              from_date: fromDate,
              to_date: toDate,
              department_id: selectedDepartment || undefined,
              course_id: selectedCourse || undefined,
            }),
            api.getDepartmentComparison({ from_date: fromDate, to_date: toDate }),
            api.getLowAttendanceReport({
              threshold,
              department_id: selectedDepartment || undefined,
              course_id: selectedCourse || undefined,
            }),
            api.getDailyReport({
              report_date: toDate,
              department_id: selectedDepartment || undefined,
              course_id: selectedCourse || undefined,
            }),
          ]);

        setSummary(summaryRes);
        setTrend(trendRes);
        setDepartmentComparison(comparisonRes);
        setLowAttendance(lowAttRes);
        setDailyReport(dailyRes);
      } catch (err) {
        console.error('Failed to load data:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [fromDate, toDate, selectedDepartment, selectedCourse, threshold]);

  // Sort low attendance students
  const sortedLowAttendance = [...lowAttendance].sort((a, b) => {
    let aVal: number | string;
    let bVal: number | string;

    switch (sortField) {
      case 'roll_number':
        aVal = a.roll_number;
        bVal = b.roll_number;
        break;
      case 'student_name':
        aVal = a.student_name;
        bVal = b.student_name;
        break;
      case 'course_code':
        aVal = a.course_code;
        bVal = b.course_code;
        break;
      default:
        aVal = a.attendance_percentage;
        bVal = b.attendance_percentage;
    }

    if (typeof aVal === 'string') {
      return sortDir === 'asc' ? aVal.localeCompare(bVal as string) : (bVal as string).localeCompare(aVal);
    }
    return sortDir === 'asc' ? aVal - (bVal as number) : (bVal as number) - aVal;
  });

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  // Pie chart data
  const pieData = summary
    ? [
        { name: 'Present', value: summary.present_distribution, color: '#22c55e' },
        { name: 'Absent', value: summary.absent_distribution, color: '#ef4444' },
      ]
    : [];

  // Export to CSV (simplified export)
  const handleExport = () => {
    let csv = '';
    
    if (activeTab === 'lowAttendance') {
      csv = 'Roll Number,Name,Department,Course,Section,Attendance %,Total Classes,Present\n';
      sortedLowAttendance.forEach((s) => {
        csv += `${s.roll_number},"${s.student_name}","${s.department_name}",${s.course_code},${s.section_name},${s.attendance_percentage}%,${s.total_classes},${s.present_count}\n`;
      });
    } else if (activeTab === 'daily') {
      csv = 'Course,Section,Total Students,Present,Absent,Attendance %\n';
      dailyReport.forEach((r) => {
        csv += `${r.course_code},"${r.course_name}",${r.section_name},${r.total_students},${r.present_count},${r.absent_count},${r.attendance_percentage}%\n`;
      });
    }

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance-report-${activeTab}-${toDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Filter courses by department
  const filteredCourses = selectedDepartment
    ? courses.filter((c) => c.department_id === selectedDepartment)
    : courses;

  return (
    <div className="page-content">
      {/* Filters */}
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">From Date</label>
          <input
            type="date"
            className="form-control"
            value={fromDate}
            max={toDate}
            onChange={(e) => setFromDate(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">To Date</label>
          <input
            type="date"
            className="form-control"
            value={toDate}
            min={fromDate}
            max={new Date().toISOString().split('T')[0]}
            onChange={(e) => setToDate(e.target.value)}
          />
        </div>
        {currentUser?.role !== 'faculty' && (
          <div className="filter-group">
            <label className="filter-label">Department</label>
            <select
              className="form-control"
              value={selectedDepartment}
              onChange={(e) => {
                setSelectedDepartment(e.target.value);
                setSelectedCourse('');
              }}
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d.department_id} value={d.department_id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="filter-group">
          <label className="filter-label">Course</label>
          <select
            className="form-control"
            value={selectedCourse}
            onChange={(e) => setSelectedCourse(e.target.value)}
          >
            <option value="">All Courses</option>
            {filteredCourses.map((c) => (
              <option key={c.course_id} value={c.course_id}>
                {c.code} - {c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Threshold %</label>
          <input
            type="number"
            className="form-control"
            value={threshold}
            min={0}
            max={100}
            onChange={(e) => setThreshold(Number(e.target.value))}
            style={{ width: '80px' }}
          />
        </div>
        <div className="filter-actions">
          <button className="btn btn-secondary btn-sm" onClick={handleExport}>
            <Download size={14} /> Export CSV
          </button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon primary">
            <Calendar size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-label">Total Classes</div>
            <div className="stat-value">{summary?.total_classes ?? '-'}</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon success">
            <TrendingUp size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-label">Average Attendance</div>
            <div className="stat-value">
              {summary?.average_attendance_percentage?.toFixed(1) ?? '-'}%
            </div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon primary">
            <Users size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-label">Total Students</div>
            <div className="stat-value">{summary?.total_students ?? '-'}</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon danger">
            <AlertTriangle size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-label">Below {threshold}%</div>
            <div className="stat-value">{summary?.students_below_threshold ?? '-'}</div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ marginBottom: 'var(--spacing-4)' }}>
        <div style={{ display: 'flex', gap: 'var(--spacing-2)' }}>
          <button
            className={`btn ${activeTab === 'overview' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('overview')}
          >
            <BarChart3 size={16} /> Overview
          </button>
          <button
            className={`btn ${activeTab === 'lowAttendance' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('lowAttendance')}
          >
            <AlertTriangle size={16} /> Low Attendance ({lowAttendance.length})
          </button>
          <button
            className={`btn ${activeTab === 'daily' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('daily')}
          >
            <Calendar size={16} /> Daily Report
          </button>
        </div>
      </div>

      {loading ? (
        <div className="loading-spinner">
          <div className="spinner"></div>
        </div>
      ) : (
        <>
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="charts-grid">
              {/* Trend Chart */}
              <div className="chart-card">
                <h3 className="chart-title">
                  <TrendingUp size={18} style={{ marginRight: 'var(--spacing-2)' }} />
                  Attendance Trend
                </h3>
                <div className="chart-wrapper">
                  {trend.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={trend}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                        <XAxis
                          dataKey="date"
                          tick={{ fontSize: 12 }}
                          tickFormatter={(value) =>
                            new Date(value).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                            })
                          }
                        />
                        <YAxis
                          domain={[0, 100]}
                          tick={{ fontSize: 12 }}
                          tickFormatter={(value) => `${value}%`}
                        />
                        <Tooltip
                          formatter={(value: number) => [`${value.toFixed(1)}%`, 'Attendance']}
                          labelFormatter={(label) =>
                            new Date(label).toLocaleDateString('en-US', {
                              weekday: 'short',
                              month: 'short',
                              day: 'numeric',
                            })
                          }
                        />
                        <Line
                          type="monotone"
                          dataKey="attendance_percentage"
                          stroke="#3b82f6"
                          strokeWidth={2}
                          dot={{ fill: '#3b82f6', r: 4 }}
                          activeDot={{ r: 6 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="empty-state" style={{ padding: 'var(--spacing-6)' }}>
                      <p className="empty-state-text">No trend data available</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Department Comparison Chart */}
              <div className="chart-card">
                <h3 className="chart-title">
                  <Building2 size={18} style={{ marginRight: 'var(--spacing-2)' }} />
                  Department Comparison
                </h3>
                <div className="chart-wrapper">
                  {departmentComparison.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={departmentComparison} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                        <XAxis
                          type="number"
                          domain={[0, 100]}
                          tick={{ fontSize: 12 }}
                          tickFormatter={(value) => `${value}%`}
                        />
                        <YAxis
                          type="category"
                          dataKey="department_name"
                          tick={{ fontSize: 12 }}
                          width={120}
                        />
                        <Tooltip
                          formatter={(value: number) => [`${value.toFixed(1)}%`, 'Attendance']}
                        />
                        <Bar dataKey="attendance_percentage" fill="#3b82f6" radius={[0, 4, 4, 0]}>
                          {departmentComparison.map((_, index) => (
                            <Cell
                              key={`cell-${index}`}
                              fill={CHART_COLORS[index % CHART_COLORS.length]}
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="empty-state" style={{ padding: 'var(--spacing-6)' }}>
                      <p className="empty-state-text">No department data available</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Present/Absent Distribution */}
              <div className="chart-card">
                <h3 className="chart-title">
                  <Users size={18} style={{ marginRight: 'var(--spacing-2)' }} />
                  Attendance Distribution
                </h3>
                <div className="chart-wrapper">
                  {pieData.length > 0 && pieData.some((d) => d.value > 0) ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={pieData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          outerRadius={100}
                          label={({ name, value }) => `${name}: ${value.toFixed(1)}%`}
                        >
                          {pieData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value: number) => `${value.toFixed(1)}%`} />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="empty-state" style={{ padding: 'var(--spacing-6)' }}>
                      <p className="empty-state-text">No distribution data available</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Low Attendance Tab */}
          {activeTab === 'lowAttendance' && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">
                  <AlertTriangle size={20} style={{ marginRight: 'var(--spacing-2)' }} />
                  Students Below {threshold}% Attendance
                </h3>
              </div>
              {sortedLowAttendance.length === 0 ? (
                <div className="empty-state">
                  <AlertTriangle size={64} className="empty-state-icon" />
                  <h3 className="empty-state-title">No Students Found</h3>
                  <p className="empty-state-text">
                    No students are below the {threshold}% attendance threshold.
                  </p>
                </div>
              ) : (
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th
                          className="sortable"
                          onClick={() => handleSort('roll_number')}
                        >
                          Roll Number{' '}
                          {sortField === 'roll_number' && (
                            <ArrowUpDown size={14} style={{ opacity: 0.5 }} />
                          )}
                        </th>
                        <th
                          className="sortable"
                          onClick={() => handleSort('student_name')}
                        >
                          Name{' '}
                          {sortField === 'student_name' && (
                            <ArrowUpDown size={14} style={{ opacity: 0.5 }} />
                          )}
                        </th>
                        <th>Department</th>
                        <th
                          className="sortable"
                          onClick={() => handleSort('course_code')}
                        >
                          Course{' '}
                          {sortField === 'course_code' && (
                            <ArrowUpDown size={14} style={{ opacity: 0.5 }} />
                          )}
                        </th>
                        <th>Section</th>
                        <th className="text-right">Total Classes</th>
                        <th className="text-right">Present</th>
                        <th
                          className="sortable text-right"
                          onClick={() => handleSort('attendance_percentage')}
                        >
                          Attendance{' '}
                          {sortField === 'attendance_percentage' && (
                            <ArrowUpDown size={14} style={{ opacity: 0.5 }} />
                          )}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {sortedLowAttendance.map((student, index) => (
                        <tr
                          key={`${student.student_id}-${student.course_code}`}
                          className={student.attendance_percentage < 60 ? 'row-danger' : 'row-warning'}
                        >
                          <td>{index + 1}</td>
                          <td>
                            <strong>{student.roll_number}</strong>
                          </td>
                          <td>{student.student_name}</td>
                          <td>{student.department_name}</td>
                          <td>{student.course_code}</td>
                          <td>{student.section_name}</td>
                          <td className="text-right">{student.total_classes}</td>
                          <td className="text-right">{student.present_count}</td>
                          <td className="text-right">
                            <span
                              className={`badge ${
                                student.attendance_percentage < 60
                                  ? 'badge-danger'
                                  : 'badge-warning'
                              }`}
                            >
                              {student.attendance_percentage.toFixed(1)}%
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Daily Report Tab */}
          {activeTab === 'daily' && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">
                  <Calendar size={20} style={{ marginRight: 'var(--spacing-2)' }} />
                  Daily Report - {new Date(toDate).toLocaleDateString()}
                </h3>
              </div>
              {dailyReport.length === 0 ? (
                <div className="empty-state">
                  <Calendar size={64} className="empty-state-icon" />
                  <h3 className="empty-state-title">No Data Found</h3>
                  <p className="empty-state-text">
                    No attendance records found for {new Date(toDate).toLocaleDateString()}.
                  </p>
                </div>
              ) : (
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Course Code</th>
                        <th>Course Name</th>
                        <th>Section</th>
                        <th className="text-right">Total Students</th>
                        <th className="text-right">Present</th>
                        <th className="text-right">Absent</th>
                        <th className="text-right">Attendance</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dailyReport.map((report, index) => (
                        <tr key={report.section_id}>
                          <td>{index + 1}</td>
                          <td>
                            <strong>{report.course_code}</strong>
                          </td>
                          <td>{report.course_name}</td>
                          <td>{report.section_name}</td>
                          <td className="text-right">{report.total_students}</td>
                          <td className="text-right">{report.present_count}</td>
                          <td className="text-right">{report.absent_count}</td>
                          <td className="text-right">
                            <span
                              className={`badge ${
                                report.attendance_percentage >= threshold
                                  ? 'badge-success'
                                  : report.attendance_percentage >= 60
                                  ? 'badge-warning'
                                  : 'badge-danger'
                              }`}
                            >
                              {report.attendance_percentage.toFixed(1)}%
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

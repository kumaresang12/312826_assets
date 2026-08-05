import { useState, useEffect } from 'react';
import { Download, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  BarChart,
  Bar,
} from 'recharts';
import type { Class, ReportSummary, Attendance, Pagination, AttendanceStatus } from '../types';
import { getClasses, getReportSummary, getReportAttendance, getExportUrl } from '../api-client';

const COLORS = {
  present: '#22C55E',
  absent: '#EF4444',
  late: '#F59E0B',
  excused: '#8B5CF6',
};

export default function ReportsPage() {
  const [classes, setClasses] = useState<Class[]>([]);
  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [records, setRecords] = useState<Attendance[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [startDate, setStartDate] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() - 30);
    return date.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [selectedClassIds, setSelectedClassIds] = useState<string[]>([]);
  const [status, setStatus] = useState<AttendanceStatus | ''>('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const fetchClasses = async () => {
      try {
        const response = await getClasses();
        setClasses(response.data);
      } catch (error) {
        console.error('Failed to load classes:', error);
      }
    };
    fetchClasses();
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [summaryRes, recordsRes] = await Promise.all([
          getReportSummary(startDate, endDate, selectedClassIds.length > 0 ? selectedClassIds : undefined),
          getReportAttendance({
            start_date: startDate,
            end_date: endDate,
            class_ids: selectedClassIds.length > 0 ? selectedClassIds : undefined,
            status: status || undefined,
            page,
            page_size: 20,
          }),
        ]);
        setSummary(summaryRes.data);
        setRecords(recordsRes.data);
        setPagination(recordsRes.pagination);
      } catch (error) {
        console.error('Failed to load report data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [startDate, endDate, selectedClassIds, status, page]);

  const handleClassToggle = (classId: string) => {
    setSelectedClassIds((prev) =>
      prev.includes(classId) ? prev.filter((id) => id !== classId) : [...prev, classId]
    );
    setPage(1);
  };

  const handleExport = () => {
    const url = getExportUrl({
      start_date: startDate,
      end_date: endDate,
      class_ids: selectedClassIds.length > 0 ? selectedClassIds : undefined,
      status: status || undefined,
    });
    
    // Add auth token
    const token = localStorage.getItem('token');
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'attendance_report.csv';
    
    // Use fetch to add auth header
    fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((response) => response.blob())
      .then((blob) => {
        const blobUrl = URL.createObjectURL(blob);
        anchor.href = blobUrl;
        anchor.click();
        URL.revokeObjectURL(blobUrl);
      });
  };

  // Prepare pie chart data
  const pieData = summary
    ? [
        { name: 'Present', value: summary.present_count, color: COLORS.present },
        { name: 'Absent', value: summary.absent_count, color: COLORS.absent },
        { name: 'Late', value: summary.late_count, color: COLORS.late },
        { name: 'Excused', value: summary.excused_count, color: COLORS.excused },
      ].filter((item) => item.value > 0)
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
          <p className="text-gray-500">Analyze attendance data and trends</p>
        </div>
        <button onClick={handleExport} className="btn btn-primary">
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="card-body">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="label">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setPage(1);
                }}
                className="input"
              />
            </div>
            <div>
              <label className="label">End Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setPage(1);
                }}
                className="input"
              />
            </div>
            <div>
              <label className="label">Status</label>
              <select
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value as AttendanceStatus | '');
                  setPage(1);
                }}
                className="select"
              >
                <option value="">All Statuses</option>
                <option value="present">Present</option>
                <option value="absent">Absent</option>
                <option value="late">Late</option>
                <option value="excused">Excused</option>
              </select>
            </div>
            <div>
              <label className="label">Classes</label>
              <div className="flex flex-wrap gap-2 mt-1">
                {classes.slice(0, 4).map((cls) => (
                  <button
                    key={cls.id}
                    onClick={() => handleClassToggle(cls.id)}
                    className={`text-xs px-2 py-1 rounded-full border transition-colors ${
                      selectedClassIds.includes(cls.id)
                        ? 'bg-primary-500 text-white border-primary-500'
                        : 'bg-white text-gray-600 border-gray-300 hover:border-primary-300'
                    }`}
                  >
                    {cls.name.length > 15 ? cls.name.substring(0, 15) + '...' : cls.name}
                  </button>
                ))}
                {selectedClassIds.length > 0 && (
                  <button
                    onClick={() => setSelectedClassIds([])}
                    className="text-xs px-2 py-1 text-gray-500 hover:text-gray-700"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="spinner w-8 h-8" />
        </div>
      ) : summary ? (
        <>
          {/* Summary Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="stat-card">
              <p className="stat-card-label">Total Records</p>
              <p className="stat-card-value">{summary.total_records}</p>
            </div>
            <div className="stat-card">
              <p className="stat-card-label">Attendance Rate</p>
              <p className="stat-card-value text-success-600">{summary.attendance_rate}%</p>
            </div>
            <div className="stat-card">
              <p className="stat-card-label">Present</p>
              <p className="stat-card-value text-success-600">{summary.present_count}</p>
            </div>
            <div className="stat-card">
              <p className="stat-card-label">Absent</p>
              <p className="stat-card-value text-danger-600">{summary.absent_count}</p>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Trend Chart */}
            <div className="card">
              <div className="card-header">
                <h2 className="text-lg font-semibold text-gray-900">Attendance Trend</h2>
              </div>
              <div className="card-body">
                <div className="chart-container">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={summary.by_date}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                      <XAxis
                        dataKey="date"
                        tickFormatter={(value) =>
                          new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                        }
                        stroke="#6B7280"
                        fontSize={12}
                      />
                      <YAxis stroke="#6B7280" fontSize={12} />
                      <Tooltip
                        contentStyle={{ borderRadius: '8px', border: '1px solid #E5E7EB' }}
                        labelFormatter={(value) => new Date(value).toLocaleDateString()}
                      />
                      <Legend />
                      <Line type="monotone" dataKey="rate" stroke="#3B82F6" strokeWidth={2} name="Rate (%)" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Pie Chart */}
            <div className="card">
              <div className="card-header">
                <h2 className="text-lg font-semibold text-gray-900">Status Distribution</h2>
              </div>
              <div className="card-body">
                <div className="chart-container">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        paddingAngle={2}
                        dataKey="value"
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Legend />
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>

          {/* Class Comparison */}
          <div className="card">
            <div className="card-header">
              <h2 className="text-lg font-semibold text-gray-900">Attendance by Class</h2>
            </div>
            <div className="card-body">
              <div className="chart-container">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={summary.by_class}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis
                      dataKey="class_name"
                      stroke="#6B7280"
                      fontSize={12}
                      tickFormatter={(value) => (value.length > 12 ? value.substring(0, 12) + '...' : value)}
                    />
                    <YAxis stroke="#6B7280" fontSize={12} />
                    <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #E5E7EB' }} />
                    <Legend />
                    <Bar dataKey="present" fill={COLORS.present} name="Present" />
                    <Bar dataKey="absent" fill={COLORS.absent} name="Absent" />
                    <Bar dataKey="late" fill={COLORS.late} name="Late" />
                    <Bar dataKey="excused" fill={COLORS.excused} name="Excused" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Data Table */}
          <div className="card">
            <div className="card-header">
              <h2 className="text-lg font-semibold text-gray-900">Detailed Records</h2>
            </div>
            <div className="card-body p-0">
              {records.length === 0 ? (
                <div className="empty-state">
                  <p>No records found for the selected filters</p>
                </div>
              ) : (
                <>
                  <div className="table-container">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>Student</th>
                          <th>Class</th>
                          <th>Status</th>
                          <th>Notes</th>
                        </tr>
                      </thead>
                      <tbody>
                        {records.map((record) => (
                          <tr key={record.id}>
                            <td>{new Date(record.date).toLocaleDateString()}</td>
                            <td>
                              <div>
                                <p className="font-medium">{record.student_name}</p>
                                <p className="text-xs text-gray-500">{record.student_code}</p>
                              </div>
                            </td>
                            <td>{record.class_name}</td>
                            <td>
                              <span className={`badge badge-${record.status}`}>{record.status}</span>
                            </td>
                            <td className="text-gray-500">{record.notes || '-'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination */}
                  {pagination && pagination.total_pages > 1 && (
                    <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200">
                      <p className="text-sm text-gray-500">
                        Page {pagination.page} of {pagination.total_pages} ({pagination.total} records)
                      </p>
                      <div className="pagination">
                        <button
                          onClick={() => setPage((p) => Math.max(1, p - 1))}
                          disabled={page === 1}
                          className="pagination-btn"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setPage((p) => Math.min(pagination.total_pages, p + 1))}
                          disabled={page === pagination.total_pages}
                          className="pagination-btn"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </>
      ) : (
        <div className="text-center text-gray-500 py-12">Failed to load report data</div>
      )}
    </div>
  );
}

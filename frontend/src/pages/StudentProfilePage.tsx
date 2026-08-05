import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Calendar, User, Phone, Mail, MapPin, CheckCircle, XCircle, Clock, Shield } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import type { Student, StudentAttendanceHistory, AttendanceStatus } from '../types';
import { getStudent, getStudentAttendanceHistory } from '../api-client';

export default function StudentProfilePage() {
  const { id } = useParams<{ id: string }>();
  const [student, setStudent] = useState<Student | null>(null);
  const [history, setHistory] = useState<StudentAttendanceHistory | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));

  useEffect(() => {
    if (!id) return;

    const fetchData = async () => {
      setLoading(true);
      try {
        const [studentRes, historyRes] = await Promise.all([
          getStudent(id),
          getStudentAttendanceHistory(id),
        ]);
        setStudent(studentRes.data);
        setHistory(historyRes.data);
      } catch (error) {
        console.error('Failed to load student:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="spinner w-8 h-8" />
      </div>
    );
  }

  if (!student || !history) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Student not found</p>
        <Link to="/students" className="btn btn-primary mt-4">
          Back to Students
        </Link>
      </div>
    );
  }

  // Process attendance data for chart
  const attendanceByDate = history.records.reduce((acc, record) => {
    const date = record.date;
    if (!acc[date]) {
      acc[date] = { date, present: 0, absent: 0, late: 0, excused: 0 };
    }
    acc[date][record.status]++;
    return acc;
  }, {} as Record<string, { date: string; present: number; absent: number; late: number; excused: number }>);

  const chartData = Object.values(attendanceByDate)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-30);

  // Build calendar data for selected month
  const [year, month] = selectedMonth.split('-').map(Number);
  const daysInMonth = new Date(year, month, 0).getDate();
  const firstDayOfMonth = new Date(year, month - 1, 1).getDay();
  
  const calendarDays: { day: number; status: AttendanceStatus | null }[] = [];
  for (let i = 0; i < firstDayOfMonth; i++) {
    calendarDays.push({ day: 0, status: null });
  }
  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const record = history.records.find((r) => r.date === dateStr);
    calendarDays.push({ day, status: record?.status || null });
  }

  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link to="/students" className="btn btn-ghost">
          <ArrowLeft className="w-4 h-4" />
          Back
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {student.first_name} {student.last_name}
          </h1>
          <p className="text-gray-500">Student ID: {student.student_id}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Student Info */}
        <div className="card">
          <div className="card-header">
            <h2 className="text-lg font-semibold text-gray-900">Student Information</h2>
          </div>
          <div className="card-body space-y-4">
            <div className="flex justify-center mb-4">
              <div className="avatar avatar-lg">
                {student.first_name[0]}{student.last_name[0]}
              </div>
            </div>

            <InfoRow icon={User} label="Full Name" value={`${student.first_name} ${student.last_name}`} />
            <InfoRow icon={Calendar} label="Date of Birth" value={student.date_of_birth ? new Date(student.date_of_birth).toLocaleDateString() : 'N/A'} />
            {student.email && <InfoRow icon={Mail} label="Email" value={student.email} />}
            {student.phone && <InfoRow icon={Phone} label="Phone" value={student.phone} />}
            {student.address && <InfoRow icon={MapPin} label="Address" value={student.address} />}
            
            {student.guardian_name && (
              <div className="pt-4 border-t border-gray-200">
                <p className="text-sm font-medium text-gray-500 mb-2">Guardian Information</p>
                <InfoRow icon={User} label="Name" value={student.guardian_name} />
                {student.guardian_phone && <InfoRow icon={Phone} label="Phone" value={student.guardian_phone} />}
              </div>
            )}
          </div>
        </div>

        {/* Attendance Stats */}
        <div className="lg:col-span-2 space-y-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <StatCard
              icon={CheckCircle}
              label="Present"
              value={history.stats.present}
              bgColor="bg-success-100"
              textColor="text-success-600"
            />
            <StatCard
              icon={XCircle}
              label="Absent"
              value={history.stats.absent}
              bgColor="bg-danger-100"
              textColor="text-danger-600"
            />
            <StatCard
              icon={Clock}
              label="Late"
              value={history.stats.late}
              bgColor="bg-warning-100"
              textColor="text-warning-600"
            />
            <StatCard
              icon={Shield}
              label="Excused"
              value={history.stats.excused}
              bgColor="bg-info-100"
              textColor="text-info-600"
            />
          </div>

          {/* Attendance Rate */}
          <div className="card">
            <div className="card-body">
              <div className="flex items-center justify-between mb-4">
                <span className="text-gray-500">Overall Attendance Rate</span>
                <span className="text-2xl font-bold text-gray-900">{history.stats.rate}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-4">
                <div
                  className="bg-primary-500 h-4 rounded-full transition-all"
                  style={{ width: `${history.stats.rate}%` }}
                />
              </div>
            </div>
          </div>

          {/* Trend Chart */}
          <div className="card">
            <div className="card-header">
              <h2 className="text-lg font-semibold text-gray-900">Attendance Trend (Last 30 Days)</h2>
            </div>
            <div className="card-body">
              <div className="chart-container">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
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
                    <Line type="monotone" dataKey="present" stroke="#22C55E" strokeWidth={2} name="Present" />
                    <Line type="monotone" dataKey="absent" stroke="#EF4444" strokeWidth={2} name="Absent" />
                    <Line type="monotone" dataKey="late" stroke="#F59E0B" strokeWidth={2} name="Late" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Attendance Calendar */}
      <div className="card">
        <div className="card-header flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">Attendance Calendar</h2>
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="input w-auto"
          />
        </div>
        <div className="card-body">
          <div className="calendar-grid mb-2">
            {weekDays.map((day) => (
              <div key={day} className="text-center text-xs font-medium text-gray-500 py-2">
                {day}
              </div>
            ))}
          </div>
          <div className="calendar-grid">
            {calendarDays.map((item, index) => (
              <div
                key={index}
                className={`calendar-day ${item.day === 0 ? 'invisible' : ''} ${
                  item.status ? item.status : ''
                }`}
                title={item.status ? `${item.status.charAt(0).toUpperCase() + item.status.slice(1)}` : undefined}
              >
                {item.day > 0 && item.day}
              </div>
            ))}
          </div>
          
          {/* Legend */}
          <div className="flex flex-wrap gap-4 mt-4 pt-4 border-t border-gray-200">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-success-100" />
              <span className="text-sm text-gray-600">Present</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-danger-100" />
              <span className="text-sm text-gray-600">Absent</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-warning-100" />
              <span className="text-sm text-gray-600">Late</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-info-100" />
              <span className="text-sm text-gray-600">Excused</span>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Records */}
      <div className="card">
        <div className="card-header">
          <h2 className="text-lg font-semibold text-gray-900">Recent Attendance Records</h2>
        </div>
        <div className="card-body p-0">
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Notes</th>
                </tr>
              </thead>
              <tbody>
                {history.records.slice(0, 10).map((record) => (
                  <tr key={record.id}>
                    <td>{new Date(record.date).toLocaleDateString()}</td>
                    <td>
                      <span className={`badge badge-${record.status}`}>{record.status}</span>
                    </td>
                    <td className="text-gray-500">{record.notes || '-'}</td>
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

function InfoRow({ icon: Icon, label, value }: { icon: typeof User; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      <Icon className="w-5 h-5 text-gray-400 mt-0.5" />
      <div>
        <p className="text-xs text-gray-500">{label}</p>
        <p className="text-sm text-gray-900">{value}</p>
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  bgColor,
  textColor,
}: {
  icon: typeof CheckCircle;
  label: string;
  value: number;
  bgColor: string;
  textColor: string;
}) {
  return (
    <div className={`p-4 rounded-lg ${bgColor}`}>
      <Icon className={`w-6 h-6 ${textColor} mb-2`} />
      <p className={`text-2xl font-bold ${textColor}`}>{value}</p>
      <p className="text-sm text-gray-600">{label}</p>
    </div>
  );
}

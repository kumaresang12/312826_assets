import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Eye, Search, Filter, Calendar } from 'lucide-react';
import { getAttendanceHistory, getClasses, getSubjects } from '../api-client';
import { Attendance, Class, Subject } from '../types';
import { useNotification } from '../context/NotificationContext';

export default function AttendanceListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useNotification();

  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [classFilter, setClassFilter] = useState(searchParams.get('class_id') || '');
  const [subjectFilter, setSubjectFilter] = useState(searchParams.get('subject_id') || '');
  const [dateFrom, setDateFrom] = useState(searchParams.get('date_from') || '');
  const [dateTo, setDateTo] = useState(searchParams.get('date_to') || '');

  useEffect(() => {
    loadOptions();
    loadAttendance();
  }, [searchParams]);

  const loadOptions = async () => {
    try {
      const [classesData, subjectsData] = await Promise.all([
        getClasses(),
        getSubjects(),
      ]);
      setClasses(classesData);
      setSubjects(subjectsData);
    } catch (error) {
      console.error('Failed to load options:', error);
    }
  };

  const loadAttendance = async () => {
    setIsLoading(true);
    try {
      const data = await getAttendanceHistory({
        class_id: searchParams.get('class_id') || undefined,
        subject_id: searchParams.get('subject_id') || undefined,
        date_from: searchParams.get('date_from') || undefined,
        date_to: searchParams.get('date_to') || undefined,
      });
      setAttendance(data);
    } catch (error) {
      console.error('Failed to load attendance:', error);
      showToast('error', 'Failed to load attendance');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFilter = () => {
    const params = new URLSearchParams();
    if (classFilter) params.set('class_id', classFilter);
    if (subjectFilter) params.set('subject_id', subjectFilter);
    if (dateFrom) params.set('date_from', dateFrom);
    if (dateTo) params.set('date_to', dateTo);
    setSearchParams(params);
  };

  const clearFilters = () => {
    setClassFilter('');
    setSubjectFilter('');
    setDateFrom('');
    setDateTo('');
    setSearchParams(new URLSearchParams());
  };

  const getStatusSummary = (record: Attendance) => {
    const present = record.entries.filter((e) => e.status === 'present').length;
    const absent = record.entries.filter((e) => e.status === 'absent').length;
    const total = record.entries.length;
    return { present, absent, total };
  };

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h1 className="page-title">Attendance Records</h1>
            <p className="page-subtitle">View and manage attendance history</p>
          </div>
          <Link to="/attendance/take" className="btn btn-primary">
            <Calendar size={18} />
            Take Attendance
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
        <div className="card-header">
          <h3 className="card-title">
            <Filter size={18} /> Filters
          </h3>
        </div>
        <div className="card-body">
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Class</label>
              <select
                className="form-select"
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
              >
                <option value="">All Classes</option>
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Subject</label>
              <select
                className="form-select"
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
              >
                <option value="">All Subjects</option>
                {subjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">From Date</label>
              <input
                type="date"
                className="form-input"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">To Date</label>
              <input
                type="date"
                className="form-input"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
              />
            </div>
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
            <button className="btn btn-primary" onClick={handleFilter}>
              <Search size={16} /> Apply Filters
            </button>
            <button className="btn btn-ghost" onClick={clearFilters}>
              Clear
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="card">
        {isLoading ? (
          <div className="loading-container">
            <div className="spinner"></div>
          </div>
        ) : attendance.length === 0 ? (
          <div className="empty-state">
            <Calendar size={48} style={{ color: 'var(--color-text-muted)' }} />
            <h3 className="empty-state-title">No attendance records found</h3>
            <p className="empty-state-description">
              {classFilter || subjectFilter || dateFrom || dateTo
                ? 'Try adjusting your filters'
                : 'Start by taking attendance for your class'}
            </p>
            <Link to="/attendance/take" className="btn btn-primary">
              Take Attendance
            </Link>
          </div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Class</th>
                  <th>Section</th>
                  <th>Subject</th>
                  <th>Present</th>
                  <th>Absent</th>
                  <th>Submitted By</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {attendance.map((record) => {
                  const summary = getStatusSummary(record);
                  return (
                    <tr key={record.id}>
                      <td>{record.date}</td>
                      <td>{record.class_name}</td>
                      <td>Section {record.section}</td>
                      <td>{record.subject_name}</td>
                      <td>
                        <span style={{ color: 'var(--color-success-600)' }}>
                          {summary.present}/{summary.total}
                        </span>
                      </td>
                      <td>
                        <span style={{ color: 'var(--color-error-600)' }}>
                          {summary.absent}
                        </span>
                      </td>
                      <td>{record.submitted_by}</td>
                      <td>
                        <div className="table-actions">
                          <Link to={`/attendance/${record.id}`} className="btn btn-ghost btn-icon">
                            <Eye size={16} />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

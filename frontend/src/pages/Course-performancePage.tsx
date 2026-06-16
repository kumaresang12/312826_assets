import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_course_performance } from '../api-client';
import type { CoursePerformanceResponse, CoursePerformanceParams, Semester } from '../types';
import { SEMESTER_OPTIONS } from '../types';
function CoursePerformancePage() {
  const navigate = useNavigate();
  const [performance, setPerformance] = useState<CoursePerformanceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<CoursePerformanceParams>({});
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await get_course_performance(filters);
        setPerformance(res.items);
      } catch (e) {
        setToast({ message: (e as Error).message, type: 'error' });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [filters]);
  const columns: Column<CoursePerformanceResponse>[] = [
    { key: 'course_code', header: 'Code' },
    { key: 'course_name', header: 'Name' },
    { key: 'department', header: 'Department' },
    { key: 'instructor_name', header: 'Instructor', render: v => v || '-' },
    { key: 'enrolled_students', header: 'Enrolled' },
    { key: 'attendance_rate', header: 'Attendance', render: v => `${Number(v).toFixed(1)}%` },
    { key: 'at_risk_count', header: 'At-Risk' },
    {
      key: 'course_id', header: 'Actions', render: (_, row) => (
        <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/courses/${row.course_id}`)}>View</button>
      )
    }
  ];
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Course Performance</h1>
          <p className="page-subtitle">Attendance performance by course</p>
        </div>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Department</label>
          <input type="text" className="input" placeholder="Filter by department..." value={filters.department || ''} onChange={e => setFilters({ ...filters, department: e.target.value || undefined })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Semester</label>
          <select className="select" value={filters.semester || ''} onChange={e => setFilters({ ...filters, semester: (e.target.value as Semester) || undefined })}>
            <option value="">All Semesters</option>
            {SEMESTER_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <DataTable data={performance} columns={columns} loading={loading} emptyMessage="No course performance data" />
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}
export default CoursePerformancePage;
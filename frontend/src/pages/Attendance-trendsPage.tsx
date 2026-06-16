import React, { useState, useEffect } from 'react';
import { get_attendance_trends, list_departments, list_courses } from '../api-client';
import type { AttendanceTrendsResponse, DepartmentResponse, CourseResponse, AttendanceTrendsParams } from '../types';
const AttendanceTrendsPage: React.FC = () => {
  const [trends, setTrends] = useState<AttendanceTrendsResponse | null>(null);
  const [departments, setDepartments] = useState<DepartmentResponse[]>([]);
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [params, setParams] = useState<AttendanceTrendsParams>({ period: 'month' });
  const [error, setError] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [trendsData, deptData, courseData] = await Promise.all([
        get_attendance_trends(params),
        list_departments({ page_size: 100 }),
        list_courses({ page_size: 100 })
      ]);
      setTrends(trendsData);
      setDepartments(deptData.items);
      setCourses(courseData.items);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [params]);
  if (loading && !trends) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Attendance Trends</h1>
        </div>
        <div className="card">
          <div className="loading-skeleton" style={{ height: '300px' }}></div>
        </div>
      </div>
    );
  }
  if (error) {
    return <div className="card" style={{ color: 'var(--error)' }}>Error: {error}</div>;
  }
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Attendance Trends</h1>
          <p className="page-subtitle">Analyze attendance patterns over time</p>
        </div>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Period</label>
          <select className="input" value={params.period || 'month'} onChange={e => setParams(p => ({ ...p, period: e.target.value as AttendanceTrendsParams['period'] }))}>
            <option value="week">Week</option>
            <option value="month">Month</option>
            <option value="semester">Semester</option>
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Department</label>
          <select className="input" value={params.department_id || ''} onChange={e => setParams(p => ({ ...p, department_id: e.target.value || undefined }))}>
            <option value="">All Departments</option>
            {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Course</label>
          <select className="input" value={params.course_id || ''} onChange={e => setParams(p => ({ ...p, course_id: e.target.value || undefined }))}>
            <option value="">All Courses</option>
            {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
      </div>
      {trends && (
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: '20px' }}>Trends - {trends.period}</h3>
          {trends.data_points.length > 0 ? (
            <div style={{ display: 'grid', gap: '16px' }}>
              {trends.data_points.map((dp, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '12px', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)' }}>
                  <span style={{ width: '100px', fontWeight: '600' }}>{dp.date}</span>
                  <div style={{ flex: 1, display: 'flex', gap: '8px' }}>
                    <div style={{ background: 'var(--success)', height: '24px', width: `${dp.present_rate * 100}%`, borderRadius: '4px' }} title={`Present: ${(dp.present_rate * 100).toFixed(1)}%`}></div>
                    <div style={{ background: 'var(--error)', height: '24px', width: `${dp.absent_rate * 100}%`, borderRadius: '4px' }} title={`Absent: ${(dp.absent_rate * 100).toFixed(1)}%`}></div>
                    <div style={{ background: 'var(--warning)', height: '24px', width: `${dp.late_rate * 100}%`, borderRadius: '4px' }} title={`Late: ${(dp.late_rate * 100).toFixed(1)}%`}></div>
                    <div style={{ background: 'var(--info)', height: '24px', width: `${dp.excused_rate * 100}%`, borderRadius: '4px' }} title={`Excused: ${(dp.excused_rate * 100).toFixed(1)}%`}></div>
                  </div>
                  <span style={{ width: '60px', textAlign: 'right', color: 'var(--success)' }}>{(dp.present_rate * 100).toFixed(0)}%</span>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: 'var(--text-secondary)', textAlign: 'center' }}>No data available for this period</p>
          )}
          <div style={{ display: 'flex', gap: '24px', marginTop: '20px', justifyContent: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><div style={{ width: '16px', height: '16px', background: 'var(--success)', borderRadius: '4px' }}></div>Present</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><div style={{ width: '16px', height: '16px', background: 'var(--error)', borderRadius: '4px' }}></div>Absent</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><div style={{ width: '16px', height: '16px', background: 'var(--warning)', borderRadius: '4px' }}></div>Late</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><div style={{ width: '16px', height: '16px', background: 'var(--info)', borderRadius: '4px' }}></div>Excused</div>
          </div>
        </div>
      )}
    </div>
  );
};
export default AttendanceTrendsPage;
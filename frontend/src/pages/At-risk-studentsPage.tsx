import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_at_risk_students, list_courses } from '../api-client';
import type { AtRiskStudent, CourseResponse, AtRiskStudentsParams } from '../types';
const AtRiskStudentsPage: React.FC = () => {
  const navigate = useNavigate();
  const [students, setStudents] = useState<AtRiskStudent[]>([]);
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [params, setParams] = useState<AtRiskStudentsParams>({ threshold: 75 });
  const [error, setError] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [studentsData, coursesData] = await Promise.all([
        get_at_risk_students(params),
        list_courses({ page_size: 100 })
      ]);
      setStudents(studentsData.items);
      setTotal(studentsData.total);
      setCourses(coursesData.items);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [params]);
  if (loading && students.length === 0) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">At-Risk Students</h1>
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
          <h1 className="page-title">At-Risk Students</h1>
          <p className="page-subtitle">{total} students below {params.threshold}% attendance</p>
        </div>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Course</label>
          <select className="input" value={params.course_id || ''} onChange={e => setParams(p => ({ ...p, course_id: e.target.value || undefined }))}>
            <option value="">All Courses</option>
            {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Threshold (%)</label>
          <input type="number" className="input" min={0} max={100} value={params.threshold || 75} onChange={e => setParams(p => ({ ...p, threshold: Number(e.target.value) }))} />
        </div>
      </div>
      {students.length > 0 ? (
        <div className="card">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {students.map(student => (
              <div key={student.student_id} className="at-risk-item" onClick={() => navigate(`/students/${student.student_id}`)}>
                <div className="at-risk-info">
                  <span className="at-risk-name">{student.full_name}</span>
                  <span className="at-risk-course">{student.student_number} • {student.course_name}</span>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{student.absences_count} absences</span>
                </div>
                <span className="at-risk-rate">{(student.attendance_rate * 100).toFixed(1)}%</span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="empty-state">
            <div className="empty-icon">🎉</div>
            <h3 className="empty-title">No At-Risk Students</h3>
            <p className="empty-text">All students are meeting the attendance threshold.</p>
          </div>
        </div>
      )}
    </div>
  );
};
export default AtRiskStudentsPage;
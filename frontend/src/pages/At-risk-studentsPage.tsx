import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_at_risk_students } from '../api-client';
import type { AtRiskStudentResponse } from '../types';
export default function AtRiskStudentsPage() {
  const navigate = useNavigate();
  const [students, setStudents] = useState<AtRiskStudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [threshold, setThreshold] = useState(75);
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await get_at_risk_students({ threshold, page, page_size: 20 });
        setStudents(res.items);
        setTotal(res.total);
        setPage(res.page);
        setTotalPages(res.total_pages);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [page, threshold]);
  if (loading) return <div className="loading"><div className="spinner" /></div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">At-Risk Students</h1>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Threshold (%)</label>
          <input className="input" type="number" min={0} max={100} value={threshold} onChange={e => setThreshold(Number(e.target.value))} />
        </div>
      </div>
      {students.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">✅</div>
          <h3 className="empty-title">No at-risk students</h3>
          <p className="empty-text">All students have attendance above {threshold}%</p>
        </div>
      ) : (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Student ID</th>
                <th>Name</th>
                <th>Program</th>
                <th>Attendance</th>
                <th>Missed</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {students.map(s => (
                <tr key={s.student_id}>
                  <td>{s.student_code}</td>
                  <td>{s.student_name}</td>
                  <td>{s.program}</td>
                  <td style={{ color: 'var(--danger)', fontWeight: 600 }}>{s.attendance_percentage.toFixed(1)}%</td>
                  <td>{s.classes_missed}</td>
                  <td>
                    <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/students/${s.student_id}`)}>View</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {totalPages > 1 && (
        <div className="pagination">
          <span className="pagination-info">Showing {students.length} of {total}</span>
          <div className="pagination-controls">
            <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <span style={{ padding: '0 12px' }}>Page {page} of {totalPages}</span>
            <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </div>
      )}
    </div>
  );
}
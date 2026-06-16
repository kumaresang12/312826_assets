import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_at_risk_students } from '../api-client';
import type { AtRiskStudentResponse, AtRiskParams } from '../types';
function AtRiskStudentsPage() {
  const navigate = useNavigate();
  const [students, setStudents] = useState<AtRiskStudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [threshold, setThreshold] = useState(75);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const loadData = async (params: AtRiskParams) => {
    setLoading(true);
    try {
      const res = await get_at_risk_students(params);
      setStudents(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData({ threshold, page, page_size: 20 }); }, [threshold, page]);
  const columns: Column<AtRiskStudentResponse>[] = [
    { key: 'student_number', header: 'Student ID' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'program', header: 'Program', render: v => v || '-' },
    { key: 'attendance_percentage', header: 'Attendance', render: v => `${Number(v).toFixed(1)}%` },
    { key: 'total_absences', header: 'Absences' },
    { key: 'consecutive_absences', header: 'Consecutive' },
    { key: 'risk_level', header: 'Risk Level', render: v => <span className={`pill ${v}`}>{v}</span> },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/students/${row.id}`)}>View</button>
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
          <h1 className="page-title">At-Risk Students</h1>
          <p className="page-subtitle">Students with attendance below threshold</p>
        </div>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Attendance Threshold (%)</label>
          <input type="number" className="input" min="0" max="100" value={threshold} onChange={e => { setThreshold(Number(e.target.value)); setPage(1); }} />
        </div>
      </div>
      <DataTable data={students} columns={columns} loading={loading} emptyMessage="No at-risk students found" />
      {totalPages > 1 && (
        <div className="pagination">
          <div className="pagination-info">Showing {students.length} of {total}</div>
          <div className="pagination-controls">
            <button className="pagination-btn" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <span style={{ padding: '0 12px', color: 'var(--text-secondary)' }}>Page {page} of {totalPages}</span>
            <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}
export default AtRiskStudentsPage;
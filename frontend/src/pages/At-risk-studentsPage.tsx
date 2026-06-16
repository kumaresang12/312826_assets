import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_at_risk_students } from '../api-client';
import type { AtRiskStudent, AtRiskStudentListParams } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function AtRiskStudentsPage() {
  const navigate = useNavigate();
  const [students, setStudents] = useState<AtRiskStudent[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [threshold, setThreshold] = useState(75);
  const [params, setParams] = useState<AtRiskStudentListParams>({ threshold: 75, page: 1, page_size: 20 });
  const loadStudents = async (p: AtRiskStudentListParams) => {
    setLoading(true);
    try {
      const data = await get_at_risk_students(p);
      setStudents(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadStudents(params); }, [params]);
  const columns: Column<AtRiskStudent>[] = [
    { key: 'student_id', header: 'Student ID' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'first_name', header: 'First Name' },
    { key: 'program', header: 'Program' },
    { key: 'attendance_percentage', header: 'Attendance %', render: (v) => (
      <span className="pill red">{Number(v).toFixed(1)}%</span>
    )},
    { key: 'classes_attended', header: 'Attended' },
    { key: 'total_classes', header: 'Total' }
  ];
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">At-Risk Students</h1>
          <p className="page-subtitle">{total} students below {threshold}% attendance</p>
        </div>
      </div>
      <div className="filters-bar">
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label" style={{ marginBottom: 4 }}>Threshold (%)</label>
          <input type="number" className="filter-input" value={threshold} min={0} max={100}
            onChange={(e) => {
              setThreshold(Number(e.target.value));
              setParams(p => ({ ...p, threshold: Number(e.target.value), page: 1 }));
            }} />
        </div>
      </div>
      <div className="card">
        <DataTable data={students} columns={columns} loading={loading}
          onRowClick={(row) => navigate(`/students/${row.id}`)}
          rowClassName={() => 'at-risk-row'}
          emptyMessage="No at-risk students found" />
        {totalPages > 1 && (
          <div className="pagination">
            <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
            <div className="pagination-controls">
              <button className="pagination-btn" disabled={page <= 1}
                onClick={() => setParams(p => ({ ...p, page: page - 1 }))}>Previous</button>
              <button className="pagination-btn" disabled={page >= totalPages}
                onClick={() => setParams(p => ({ ...p, page: page + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
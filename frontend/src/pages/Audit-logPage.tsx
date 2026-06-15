import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_student, get_student_audit_log } from '../api-client';
import type { StudentResponse, AuditLogResponse } from '../types';
import DataTable from '../components/DataTable';

export default function AuditLogPage() {
  const { studentId } = useParams<{ studentId: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<StudentResponse | null>(null);
  const [logs, setLogs] = useState<AuditLogResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    const load = async () => {
      if (!studentId) return;
      setLoading(true);
      try {
        const [s, l] = await Promise.all([get_student(studentId), get_student_audit_log(studentId, page)]);
        setStudent(s);
        setLogs(l.items);
        setTotal(l.total);
      } catch {
        setLogs([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [studentId, page]);

  const columns = [
    { key: 'action' as keyof AuditLogResponse, header: 'Action' },
    { key: 'field_name' as keyof AuditLogResponse, header: 'Field' },
    { key: 'old_value' as keyof AuditLogResponse, header: 'Old Value' },
    { key: 'new_value' as keyof AuditLogResponse, header: 'New Value' },
    { key: 'changed_by' as keyof AuditLogResponse, header: 'Changed By' },
    { key: 'changed_at' as keyof AuditLogResponse, header: 'Changed At', render: (v: AuditLogResponse[keyof AuditLogResponse]) => v ? new Date(v as string).toLocaleString() : '-' },
  ];

  const totalPages = Math.ceil(total / 20);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Audit Log</h1>
        <p className="page-subtitle">{student?.full_name}</p>
      </div>
      <button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
      {loading ? (
        <div className="loading">Loading...</div>
      ) : logs.length === 0 ? (
        <div className="empty-state">No audit logs found.</div>
      ) : (
        <>
          <DataTable<AuditLogResponse> data={logs} columns={columns} />
          <div className="pagination">
            <button disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <span>Page {page} of {totalPages}</span>
            <button disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </>
      )}
    </div>
  );
}
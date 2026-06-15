import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_student_audit_trail, get_attendance_audit_trail } from '../api-client';
import type { AuditTrailEntry } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function AuditTrailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [entries, setEntries] = useState<AuditTrailEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const isStudentAudit = window.location.pathname.includes('/students/');

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      setLoading(true);
      try {
        const res = isStudentAudit
          ? await get_student_audit_trail(id)
          : await get_attendance_audit_trail(id);
        setEntries(res.items);
      } catch (e) {
        setToast((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id, isStudentAudit]);

  const columns: Column<AuditTrailEntry>[] = [
    { key: 'created_at', header: 'Date', render: v => new Date(String(v)).toLocaleString() },
    { key: 'action', header: 'Action', render: v => <span className="badge badge-blue">{String(v)}</span> },
    { key: 'user_name', header: 'User' },
    { key: 'changes', header: 'Changes', render: v => (
      <code style={{ fontSize: '11px' }}>{JSON.stringify(v).slice(0, 50)}...</code>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Audit Trail</h1>
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
      </div>

      <div className="card">
        <DataTable data={entries} columns={columns} keyField="id" loading={loading} emptyMessage="No audit entries found." />
      </div>

      {toast && (
        <div className="toast toast-error" onClick={() => setToast(null)}>{toast}</div>
      )}
    </div>
  );
}
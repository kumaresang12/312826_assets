import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_chronic_absenteeism_alerts } from '../api-client';
import type { ChronicAbsenteeismResponse, ChronicAbsenteeItem } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function ChronicAbsenteeismPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<ChronicAbsenteeismResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await get_chronic_absenteeism_alerts({ page, page_size: 20 });
        setData(res);
      } catch (e) {
        setToast((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [page]);

  const columns: Column<ChronicAbsenteeItem>[] = [
    { key: 'student_id_number', header: 'ID' },
    { key: 'student_name', header: 'Name' },
    { key: 'grade_level', header: 'Grade' },
    { key: 'section', header: 'Section' },
    { key: 'absence_rate', header: 'Absence Rate', render: v => <span className="chronic-badge">{Number(v).toFixed(1)}%</span> },
    { key: 'total_absences', header: 'Total Absences' },
    { key: 'last_absence_date', header: 'Last Absence', render: v => String(v || '-') },
    { key: 'notification_sent', header: 'Notified', render: v => v ? '✓' : '' },
    { key: 'student_id', header: 'Actions', render: (_, row) => (
      <button className="btn btn-ghost btn-sm" onClick={() => navigate(`/students/${row.student_id}`)}>View</button>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Chronic Absenteeism</h1>
        <button className="btn btn-secondary" onClick={() => navigate('/dashboard')}>← Back</button>
      </div>

      <div className="card">
        <DataTable data={data?.items || []} columns={columns} keyField="student_id" loading={loading} emptyMessage="No chronic absentees." />
        <div className="pagination">
          <span className="pagination-info">Page {page} of {data?.meta.total_pages || 1}</span>
          <div className="pagination-buttons">
            <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <button className="btn btn-secondary btn-sm" disabled={page >= (data?.meta.total_pages || 1)} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </div>
      </div>

      {toast && <div className="toast toast-error" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}
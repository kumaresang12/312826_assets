import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_student_history, get_student } from '../api-client';
import type { StudentHistoryListResponse, StudentResponse } from '../types';
export default function HistoryPage() {
  const { studentId } = useParams<{ studentId: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<StudentResponse | null>(null);
  const [history, setHistory] = useState<StudentHistoryListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!studentId) return;
    const load = async () => {
      try {
        const [s, h] = await Promise.all([get_student(studentId), get_student_history(studentId)]);
        setStudent(s);
        setHistory(h);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    load();
  }, [studentId]);
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Student History</h1>
          <p className="page-subtitle">{student ? `${student.first_name} ${student.last_name} (${student.student_number})` : ''}</p>
        </div>
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
      </div>
      <div className="card">
        <div className="card-body">
          {history?.items.length === 0 ? (
            <div className="empty-state"><div className="empty-state-title">No history records found</div></div>
          ) : (
            <table className="data-table">
              <thead><tr><th>Version</th><th>Changed By</th><th>Changed At</th><th>Changes</th></tr></thead>
              <tbody>
                {history?.items.map(item => (
                  <tr key={item.id}>
                    <td>{item.version}</td>
                    <td>{item.changed_by}</td>
                    <td>{new Date(item.changed_at).toLocaleString()}</td>
                    <td><pre style={{ fontSize: '0.75rem', margin: 0 }}>{JSON.stringify(item.changes, null, 2)}</pre></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { export_students_csv } from '../api-client';
export default function ExportPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handleExport = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const blob = await export_students_csv(id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `students_${id}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Export Students</h1>
        <button className="btn btn-secondary" onClick={() => navigate(`/classes/${id}`)}>Back to Class</button>
      </div>
      <div className="card">
        <p style={{ marginBottom: '1rem' }}>Download all students in this class as a CSV file.</p>
        <button className="btn btn-primary" onClick={handleExport} disabled={loading}>
          {loading ? 'Downloading...' : 'Download CSV'}
        </button>
        {error && <p style={{ color: 'var(--danger)', marginTop: '1rem' }}>{error}</p>}
      </div>
    </div>
  );
}
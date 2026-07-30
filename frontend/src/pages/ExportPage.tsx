import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { export_students_csv } from '../api-client';

export default function ExportPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleExport = async () => {
    setLoading(true);
    setError(null);
    try {
      const blob = await export_students_csv();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'students.csv';
      a.click();
      URL.revokeObjectURL(url);
      setSuccess(true);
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
        <button className="btn btn-secondary" onClick={() => navigate('/students')}>← Back to Students</button>
      </div>
      <div className="card">
        <p style={{ marginBottom: '1rem' }}>Download all student records as a CSV file.</p>
        <button className="btn btn-primary" onClick={handleExport} disabled={loading}>{loading ? 'Exporting...' : 'Download CSV'}</button>
        {error && <div style={{ color: 'var(--color-danger)', marginTop: '1rem' }}>{error}</div>}
        {success && <div style={{ color: 'var(--color-success)', marginTop: '1rem' }}>Export downloaded successfully!</div>}
      </div>
    </div>
  );
}
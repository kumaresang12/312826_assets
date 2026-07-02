import { useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { import_students_csv } from '../api-client';
import type { ImportResultResponse } from '../types';
export default function ImportPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const [result, setResult] = useState<ImportResultResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!id || !e.target.files?.[0]) return;
    setLoading(true);
    setError(null);
    try {
      const res = await import_students_csv(id, e.target.files[0]);
      setResult(res);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Import Students</h1>
        <button className="btn btn-secondary" onClick={() => navigate(`/classes/${id}`)}>Back to Class</button>
      </div>
      <div className="card">
        <p style={{ marginBottom: '1rem' }}>Upload a CSV file with columns: first_name, last_name, student_number (optional), email (optional)</p>
        <input type="file" accept=".csv" ref={fileRef} onChange={handleImport} />
        {loading && <p>Importing...</p>}
        {error && <p style={{ color: 'var(--danger)' }}>{error}</p>}
        {result && (
          <div style={{ marginTop: '1rem' }}>
            <p className="rate-good">Imported: {result.imported_count}</p>
            {result.failed_count > 0 && <p className="rate-danger">Failed: {result.failed_count}</p>}
            {result.errors.length > 0 && (
              <ul>
                {result.errors.map((e, i) => <li key={i}>Row {e.row}: {e.message}</li>)}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
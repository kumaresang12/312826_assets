import React, { useState } from 'react';
import { bulk_create_users } from '../api-client';

export default function BulkPage() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ created_count: number; errors: Array<{ row: number; message: string }> } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await bulk_create_users(file);
      setResult(response);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Bulk Import Users</h1>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="card">
        <div className="card-header">
          Upload CSV File
        </div>
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            <div className="form">
              <div className="form-group">
                <label className="form-label">CSV File *</label>
                <input
                  type="file"
                  className="form-input"
                  accept=".csv"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  required
                />
                <small>Expected columns: email, password, role, first_name, last_name</small>
              </div>
              <button type="submit" className="btn btn-primary" disabled={loading || !file}>
                {loading ? 'Importing...' : 'Import Users'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {result && (
        <div className="card">
          <div className="card-header">
            Import Results
          </div>
          <div className="card-body">
            <div className="success">
              Successfully created {result.created_count} users
            </div>
            
            {result.errors.length > 0 && (
              <div>
                <h4>Errors:</h4>
                <ul>
                  {result.errors.map((err, index) => (
                    <li key={index}>Row {err.row}: {err.message}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
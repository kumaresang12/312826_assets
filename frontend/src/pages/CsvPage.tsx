import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { export_attendance_csv, get_classes } from '../api-client';
import type { ExportRequest, ClassResponse } from '../types';

export default function CsvPage() {
  const navigate = useNavigate();
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<ExportRequest>({
    date_from: '',
    date_to: '',
    class_id: '',
    student_id: '',
    status: undefined
  });
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const loadClasses = async () => {
      try {
        const data = await get_classes();
        setClasses(data.items);
      } catch (err) {
        console.error('Failed to load classes:', err);
      }
    };
    loadClasses();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleExport = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError(null);
      const blob = await export_attendance_csv(form);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'attendance-report.csv';
      a.click();
      URL.revokeObjectURL(url);
      setToast('CSV export completed successfully');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Export CSV</h1>
        <p className="page-subtitle">Export attendance data as CSV file.</p>
      </div>

      <div className="card">
        <form onSubmit={handleExport}>
          <div className="form-group">
            <label className="form-label">Date From *</label>
            <input
              type="date"
              className="form-input"
              value={form.date_from}
              onChange={(e) => setForm({ ...form, date_from: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Date To *</label>
            <input
              type="date"
              className="form-input"
              value={form.date_to}
              onChange={(e) => setForm({ ...form, date_to: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Class (Optional)</label>
            <select
              className="form-input"
              value={form.class_id || ''}
              onChange={(e) => setForm({ ...form, class_id: e.target.value || undefined })}
            >
              <option value="">All Classes</option>
              {classes.map(cls => (
                <option key={cls.id} value={cls.id}>{cls.name}</option>
              ))}
            </select>
          </div>
          
          {error && (
            <div style={{ color: 'var(--error)', marginBottom: '1rem' }}>
              {error}
            </div>
          )}
          
          <div style={{ display: 'flex', gap: '1rem' }}>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Exporting...' : 'Export CSV'}
            </button>
            <button type="button" onClick={() => navigate('/reports')} className="btn btn-secondary">
              Back to Reports
            </button>
          </div>
        </form>
      </div>

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}
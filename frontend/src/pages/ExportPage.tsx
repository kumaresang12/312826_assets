import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { export_students } from '../api-client';
import { STUDENT_STATUS_OPTIONS, EXPORT_FORMAT_OPTIONS } from '../types';
import type { StudentStatus, ExportFormat } from '../types';

export default function ExportPage() {
  const navigate = useNavigate();
  const [format, setFormat] = useState<ExportFormat>('csv');
  const [gradeLevel, setGradeLevel] = useState('');
  const [status, setStatus] = useState<StudentStatus | ''>('');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const handleExport = async () => {
    setLoading(true);
    try {
      const blob = await export_students({
        format,
        grade_level: gradeLevel || undefined,
        status: status || undefined
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `students.${format === 'excel' ? 'xlsx' : format}`;
      a.click();
      URL.revokeObjectURL(url);
      setToast({ message: 'Export successful', type: 'success' });
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Export Students</h1>
        <button className="btn btn-secondary" onClick={() => navigate('/students')}>← Back</button>
      </div>

      <div className="card">
        <div className="form-group">
          <label className="form-label">Format</label>
          <select className="form-select" value={format} onChange={(e) => setFormat(e.target.value as ExportFormat)}>
            {EXPORT_FORMAT_OPTIONS.map(f => <option key={f} value={f}>{f.toUpperCase()}</option>)}
          </select>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Grade Level</label>
            <select className="form-select" value={gradeLevel} onChange={(e) => setGradeLevel(e.target.value)}>
              <option value="">All Grades</option>
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'].map(g => <option key={g} value={g}>Grade {g}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <select className="form-select" value={status} onChange={(e) => setStatus(e.target.value as StudentStatus | '')}>
              <option value="">All Statuses</option>
              {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>
        <button className="btn btn-primary" onClick={handleExport} disabled={loading}>
          {loading ? 'Exporting...' : 'Export'}
        </button>
      </div>

      {toast && (
        <div className={`toast ${toast.type}`} onClick={() => setToast(null)}>{toast.message}</div>
      )}
    </div>
  );
}
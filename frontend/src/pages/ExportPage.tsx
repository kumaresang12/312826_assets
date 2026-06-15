import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { export_students } from '../api-client';
import { REPORT_FORMAT_OPTIONS } from '../types';

export default function ExportPage() {
  const navigate = useNavigate();
  const [format, setFormat] = useState<'pdf' | 'excel' | 'csv'>('excel');
  const [includeContacts, setIncludeContacts] = useState(true);
  const [gradeLevel, setGradeLevel] = useState('');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const handleExport = async () => {
    setLoading(true);
    try {
      const blob = await export_students(format, includeContacts, gradeLevel || undefined);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `students_export.${format === 'excel' ? 'xlsx' : format}`;
      a.click();
      URL.revokeObjectURL(url);
      setToast('Export downloaded successfully');
    } catch (e) {
      setToast((e as Error).message);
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
        <div className="card-body">
          <div className="form-group">
            <label className="form-label">Export Format</label>
            <select className="form-select" value={format} onChange={e => setFormat(e.target.value as typeof format)}>
              {REPORT_FORMAT_OPTIONS.map(f => <option key={f} value={f}>{f.toUpperCase()}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Grade Level (Optional)</label>
            <select className="form-select" value={gradeLevel} onChange={e => setGradeLevel(e.target.value)}>
              <option value="">All Grades</option>
              {['K', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'].map(g => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-checkbox-group">
              <input type="checkbox" className="form-checkbox" checked={includeContacts} onChange={e => setIncludeContacts(e.target.checked)} />
              Include Emergency Contacts
            </label>
          </div>
          <button className="btn btn-primary" onClick={handleExport} disabled={loading}>
            {loading ? 'Exporting...' : 'Download Export'}
          </button>
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`} onClick={() => setToast(null)}>
          {toast}
        </div>
      )}
    </div>
  );
}
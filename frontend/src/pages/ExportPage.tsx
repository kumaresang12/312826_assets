import { useState, useEffect } from 'react';
import { export_students, list_programs } from '../api-client';
import type { ExportParams, ProgramResponse, RegistrationStatus } from '../types';
import { REGISTRATION_STATUS_OPTIONS } from '../types';
export default function ExportPage() {
  const [programs, setPrograms] = useState<ProgramResponse[]>([]);
  const [params, setParams] = useState<ExportParams>({});
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await list_programs();
        setPrograms(data);
      } catch (e) {
        console.error(e);
      }
    };
    load();
  }, []);
  const handleExport = async () => {
    setExporting(true);
    try {
      const blob = await export_students(params);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `students_export_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      setToast('Export completed');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setExporting(false);
      setTimeout(() => setToast(null), 3000);
    }
  };
  return (
    <div>
      {toast && <div className="toast">{toast}</div>}
      <div className="page-header">
        <h1 className="page-title">Export Students</h1>
      </div>
      <div className="card">
        <h3 style={{ marginBottom: '1rem' }}>Export Filters</h3>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              className="form-select"
              value={params.registration_status || ''}
              onChange={e => setParams(prev => ({ ...prev, registration_status: e.target.value as RegistrationStatus || undefined }))}
            >
              <option value="">All Statuses</option>
              {REGISTRATION_STATUS_OPTIONS.map(s => (
                <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Program</label>
            <select
              className="form-select"
              value={params.program_id || ''}
              onChange={e => setParams(prev => ({ ...prev, program_id: e.target.value || undefined }))}
            >
              <option value="">All Programs</option>
              {programs.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">From Date</label>
            <input
              type="date"
              className="form-input"
              value={params.date_from || ''}
              onChange={e => setParams(prev => ({ ...prev, date_from: e.target.value || undefined }))}
            />
          </div>
          <div className="form-group">
            <label className="form-label">To Date</label>
            <input
              type="date"
              className="form-input"
              value={params.date_to || ''}
              onChange={e => setParams(prev => ({ ...prev, date_to: e.target.value || undefined }))}
            />
          </div>
        </div>
        <div style={{ marginTop: '1.5rem' }}>
          <button className="btn btn-primary" onClick={handleExport} disabled={exporting}>
            {exporting ? 'Exporting...' : '📥 Download CSV'}
          </button>
        </div>
      </div>
    </div>
  );
}
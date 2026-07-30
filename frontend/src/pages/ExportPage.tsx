import { useState } from 'react';
import { export_students } from '../api-client';
import type { Status, StudentExportParams } from '../types';
import { STATUS_OPTIONS } from '../types';
export default function ExportPage() {
  const [params, setParams] = useState<StudentExportParams>({});
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3000);
  };
  const handleExport = async () => {
    setExporting(true);
    try {
      const blob = await export_students(params);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `students-export-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('success', 'Export completed successfully');
    } catch (e) {
      showToast('error', (e as Error).message);
    } finally {
      setExporting(false);
    }
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Export Students</h1>
        <p className="page-subtitle">Download student data as CSV</p>
      </div>
      <div className="card">
        <div className="filters-bar" style={{ marginBottom: 0 }}>
          <div className="filter-group">
            <label>Status</label>
            <select value={params.status || ''} onChange={e => setParams(p => ({ ...p, status: (e.target.value as Status) || undefined }))}>
              <option value="">All</option>
              {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label>From Date</label>
            <input type="date" value={params.date_from || ''} onChange={e => setParams(p => ({ ...p, date_from: e.target.value || undefined }))} />
          </div>
          <div className="filter-group">
            <label>To Date</label>
            <input type="date" value={params.date_to || ''} onChange={e => setParams(p => ({ ...p, date_to: e.target.value || undefined }))} />
          </div>
          <button className="btn btn-primary" onClick={handleExport} disabled={exporting}>
            {exporting ? 'Exporting...' : 'Download CSV'}
          </button>
        </div>
      </div>
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}
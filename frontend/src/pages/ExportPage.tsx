import { useState, useEffect } from 'react';
import { export_audit_logs } from '../api-client';
export default function ExportPage() {
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleExport = async () => {
    if (!dateFrom || !dateTo) {
      setToast('Please select both dates');
      return;
    }
    setExporting(true);
    try {
      const blob = await export_audit_logs(dateFrom, dateTo);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `audit-logs-${dateFrom}-${dateTo}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
      setToast('Export downloaded');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setExporting(false);
    }
  };
  return (
    <div>
      <h1 style={{ marginBottom: '1.5rem' }}>Export Audit Logs</h1>
      <div className="card">
        <p style={{ marginBottom: '1.5rem', color: 'var(--gray-600)' }}>
          Select a date range to export audit logs as a CSV file.
        </p>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Date From <span className="required">*</span></label>
            <input
              type="date"
              className="input form-input"
              value={dateFrom}
              onChange={e => setDateFrom(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Date To <span className="required">*</span></label>
            <input
              type="date"
              className="input form-input"
              value={dateTo}
              onChange={e => setDateTo(e.target.value)}
              required
            />
          </div>
        </div>
        <button
          className="btn btn-primary"
          onClick={handleExport}
          disabled={exporting || !dateFrom || !dateTo}
          style={{ marginTop: '1rem' }}
        >
          {exporting ? 'Exporting...' : '📥 Download CSV'}
        </button>
      </div>
      {toast && <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`}>{toast}</div>}
    </div>
  );
}
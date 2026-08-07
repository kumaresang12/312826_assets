import { useState, useEffect } from 'react';
import { export_expenses } from '../api-client';
import type { Status } from '../types';
import { STATUS_OPTIONS } from '../types';
export default function ExportPage() {
  const [filters, setFilters] = useState<{ status?: Status; date_from?: string; date_to?: string }>({});
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleExport = async () => {
    setExporting(true);
    try {
      const blob = await export_expenses(filters);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `expenses-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
      setToast({ type: 'success', message: 'Export started' });
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    }
    setExporting(false);
  };
  return (
    <div>
      <div className="topbar">
        <h1 className="page-title">Export Expenses</h1>
      </div>
      <div className="card">
        <div className="filters">
          <div className="filter-item">
            <label className="form-label">Status</label>
            <select className="form-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as Status || undefined })}>
              <option value="">All Status</option>
              {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="filter-item">
            <label className="form-label">From Date</label>
            <input type="date" className="form-input" value={filters.date_from || ''} onChange={e => setFilters({ ...filters, date_from: e.target.value || undefined })} />
          </div>
          <div className="filter-item">
            <label className="form-label">To Date</label>
            <input type="date" className="form-input" value={filters.date_to || ''} onChange={e => setFilters({ ...filters, date_to: e.target.value || undefined })} />
          </div>
        </div>
        <div style={{ marginTop: '1.5rem' }}>
          <button className="btn btn-primary" onClick={handleExport} disabled={exporting}>
            {exporting ? 'Exporting...' : '📥 Export to CSV'}
          </button>
        </div>
      </div>
      {toast && <div className={`toast ${toast.type === 'error' ? 'toast-error' : 'toast-success'}`}>{toast.message}</div>}
    </div>
  );
}
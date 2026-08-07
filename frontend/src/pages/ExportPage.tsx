import { useState } from 'react';
import { export_requests } from '../api-client';

export default function ExportPage() {
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const handleExport = async () => {
    setLoading(true);
    try {
      const blob = await export_requests();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'requests.csv';
      a.click();
      URL.revokeObjectURL(url);
      setToast('Export complete');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div>
      <h1 className="page-title">Export Requests</h1>
      <div className="card">
        <p>Download all requests as CSV file.</p>
        <button className="btn btn-primary" onClick={handleExport} disabled={loading}>{loading ? 'Exporting...' : 'Download CSV'}</button>
      </div>
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}
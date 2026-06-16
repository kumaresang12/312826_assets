import { useState, useEffect } from 'react';
import { download_report } from '../api-client';
import type { ReportResponse } from '../types';
export default function ReportsPage() {
  const [reports, setReports] = useState<ReportResponse[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const handleDownload = async (id: string) => {
    try {
      const blob = await download_report(id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `report-${id}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      setToast('Download started');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Reports</h1>
      </div>
      <div className="card">
        <div className="card-title">Generated Reports</div>
        {reports.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📄</div>
            <div className="empty-state-text">No reports generated yet</div>
          </div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Report Type</th>
                  <th>Format</th>
                  <th>Status</th>
                  <th>Created At</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {reports.map(report => (
                  <tr key={report.id}>
                    <td>{report.report_type}</td>
                    <td>{report.format}</td>
                    <td><span className={`pill pill-${report.status}`}>{report.status}</span></td>
                    <td>{new Date(report.created_at).toLocaleString()}</td>
                    <td>
                      {report.status === 'completed' && (
                        <button className="icon-button" onClick={() => handleDownload(report.id)} title="Download">⬇️</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {toast && (
        <div className={`toast ${toast.includes('success') ? 'toast-success' : 'toast-error'}`}>
          <div className="toast-message">{toast}</div>
        </div>
      )}
    </div>
  );
}
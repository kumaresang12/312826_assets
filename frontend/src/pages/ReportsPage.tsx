import { useState, useEffect } from 'react';
import { generate_report, get_report } from '../api-client';
import { REPORT_TYPE_OPTIONS, REPORT_FORMAT_OPTIONS } from '../types';
import type { ReportGenerateRequest, ReportResponse, ReportType, ReportFormat } from '../types';
export default function ReportsPage() {
  const [reports, setReports] = useState<ReportResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [formData, setFormData] = useState<ReportGenerateRequest>({
    report_type: 'student_roster',
    format: 'csv',
    filters: {
      class_id: '',
      program: '',
      date_from: '',
      date_to: ''
    }
  });
  const [pollingJobs, setPollingJobs] = useState<Set<string>>(new Set());
  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await generate_report(formData);
      setToast('Report generation started');
      setTimeout(() => setToast(null), 3000);
      const newReport: ReportResponse = {
        id: response.report_id,
        report_type: formData.report_type,
        format: formData.format,
        status: response.status,
        download_url: null,
        file_size: null,
        error_message: null,
        created_at: new Date().toISOString(),
        completed_at: null
      };
      setReports([newReport, ...reports]);
      startPolling(response.report_id);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 5000);
    } finally {
      setLoading(false);
    }
  };
  const startPolling = (reportId: string) => {
    if (pollingJobs.has(reportId)) return;
    setPollingJobs(new Set(pollingJobs).add(reportId));
    const interval = setInterval(async () => {
      try {
        const result = await get_report(reportId);
        if (typeof result === 'object' && 'status' in result) {
          const updated = result as ReportResponse;
          setReports(prev => prev.map(r => r.id === reportId ? updated : r));
          if (updated.status === 'completed' || updated.status === 'failed') {
            clearInterval(interval);
            setPollingJobs(prev => {
              const next = new Set(prev);
              next.delete(reportId);
              return next;
            });
          }
        }
      } catch (e) {
        clearInterval(interval);
      }
    }, 3000);
  };
  const handleDownload = async (reportId: string) => {
    try {
      const result = await get_report(reportId);
      if (result instanceof Blob) {
        const url = window.URL.createObjectURL(result);
        const a = document.createElement('a');
        a.href = url;
        a.download = `report_${reportId}.${formData.format}`;
        a.click();
        window.URL.revokeObjectURL(url);
        setToast('Download started');
        setTimeout(() => setToast(null), 3000);
      }
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 5000);
    }
  };
  const handleRetry = async (report: ReportResponse) => {
    setLoading(true);
    try {
      const request: ReportGenerateRequest = {
        report_type: report.report_type,
        format: report.format,
        filters: {}
      };
      const response = await generate_report(request);
      setToast('Report generation restarted');
      setTimeout(() => setToast(null), 3000);
      const newReport: ReportResponse = {
        id: response.report_id,
        report_type: report.report_type,
        format: report.format,
        status: response.status,
        download_url: null,
        file_size: null,
        error_message: null,
        created_at: new Date().toISOString(),
        completed_at: null
      };
      setReports([newReport, ...reports]);
      startPolling(response.report_id);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 5000);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div>
      <h1 className="page-title">Reports</h1>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Generate Report</h2>
        </div>
        <form onSubmit={handleGenerate}>
          <div className="form-row">
            <div className="form-group">
              <label>Report Type *</label>
              <select value={formData.report_type} onChange={(e) => setFormData({ ...formData, report_type: e.target.value as ReportType })}>
                {REPORT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Format *</label>
              <div style={{ display: 'flex', gap: 'var(--spacing-md)' }}>
                {REPORT_FORMAT_OPTIONS.map(f => (
                  <label key={f} className="checkbox-label">
                    <input type="radio" name="format" value={f} checked={formData.format === f} onChange={(e) => setFormData({ ...formData, format: e.target.value as ReportFormat })} />
                    {f.toUpperCase()}
                  </label>
                ))}
              </div>
            </div>
          </div>
          <div className="card-header" style={{ marginTop: 'var(--spacing-lg)' }}>
            <h3 style={{ fontSize: '1rem', margin: 0 }}>Filters (optional)</h3>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Class ID</label>
              <input type="text" placeholder="Optional" value={formData.filters?.class_id || ''} onChange={(e) => setFormData({ ...formData, filters: { ...formData.filters, class_id: e.target.value } })} />
            </div>
            <div className="form-group">
              <label>Program</label>
              <input type="text" placeholder="Optional" value={formData.filters?.program || ''} onChange={(e) => setFormData({ ...formData, filters: { ...formData.filters, program: e.target.value } })} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Date From</label>
              <input type="date" value={formData.filters?.date_from || ''} onChange={(e) => setFormData({ ...formData, filters: { ...formData.filters, date_from: e.target.value } })} />
            </div>
            <div className="form-group">
              <label>Date To</label>
              <input type="date" value={formData.filters?.date_to || ''} onChange={(e) => setFormData({ ...formData, filters: { ...formData.filters, date_to: e.target.value } })} />
            </div>
          </div>
          <div style={{ marginTop: 'var(--spacing-lg)' }}>
            <button type="submit" disabled={loading}>
              {loading ? 'Generating...' : 'Generate Report'}
            </button>
          </div>
        </form>
      </div>
      <div className="card" style={{ marginTop: 'var(--spacing-xl)' }}>
        <div className="card-header">
          <h2 className="card-title">Active Reports</h2>
        </div>
        {reports.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-title">No reports generated</div>
            <p>Generate a report using the form above.</p>
          </div>
        ) : (
          <table>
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
              {reports.map((report) => (
                <tr key={report.id}>
                  <td>{report.report_type.replace(/_/g, ' ')}</td>
                  <td>{report.format.toUpperCase()}</td>
                  <td>
                    <span className={`pill ${report.status}`}>{report.status}</span>
                  </td>
                  <td>{new Date(report.created_at).toLocaleString()}</td>
                  <td>
                    {report.status === 'completed' && (
                      <button className="icon-button ghost" onClick={() => handleDownload(report.id)}>
                        Download
                      </button>
                    )}
                    {report.status === 'failed' && (
                      <button className="icon-button ghost" onClick={() => handleRetry(report)}>
                        Retry
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
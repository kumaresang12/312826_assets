import { useState, useEffect } from 'react';
import { Download, FileText, Calendar } from 'lucide-react';
import * as api from '../api-client';
import type { ReportConfig, ReportResponse, User } from '../types';

export default function ReportsPage() {
  const [reportConfig, setReportConfig] = useState<ReportConfig>({
    start_date: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    end_date: new Date().toISOString().split('T')[0],
    librarian_id: null,
    metric_type: 'both',
    grouping: 'daily',
  });
  const [report, setReport] = useState<ReportResponse | null>(null);
  const [librarians, setLibrarians] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchLibrarians = async () => {
      try {
        const users = await api.getUsers('LIBRARIAN');
        setLibrarians(users);
      } catch (err) {
        console.error('Failed to fetch librarians:', err);
      }
    };
    fetchLibrarians();
  }, []);

  const handleGenerateReport = async () => {
    try {
      setLoading(true);
      setError('');
      const result = await api.generateStaffReport(reportConfig);
      setReport(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate report');
    } finally {
      setLoading(false);
    }
  };

  const handleExportCSV = () => {
    const url = api.getReportExportUrl(
      reportConfig.start_date,
      reportConfig.end_date,
      reportConfig.librarian_id || undefined,
      reportConfig.metric_type,
      reportConfig.grouping
    );
    
    // Add auth token to URL
    const token = localStorage.getItem('auth_token');
    const separator = url.includes('?') ? '&' : '?';
    const authUrl = `${url}${separator}token=${token}`;
    
    window.open(authUrl, '_blank');
  };

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Staff Performance Reports</h1>
        <div className="page-actions">
          {report && (
            <button className="btn btn-secondary" onClick={handleExportCSV}>
              <Download size={16} />
              Export CSV
            </button>
          )}
        </div>
      </div>

      <div className="page-content">
        {error && <div className="alert alert-danger">{error}</div>}

        {/* Report Configuration */}
        <div className="card mb-6">
          <div className="card-header">
            <h3 className="card-title">Report Configuration</h3>
          </div>
          <div className="card-body">
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Start Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={reportConfig.start_date}
                  onChange={(e) => setReportConfig({ ...reportConfig, start_date: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">End Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={reportConfig.end_date}
                  onChange={(e) => setReportConfig({ ...reportConfig, end_date: e.target.value })}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Librarian</label>
                <select
                  className="form-select"
                  value={reportConfig.librarian_id || ''}
                  onChange={(e) => setReportConfig({ ...reportConfig, librarian_id: e.target.value || null })}
                >
                  <option value="">All Librarians</option>
                  {librarians.map((lib) => (
                    <option key={lib.id} value={lib.id}>
                      {lib.first_name} {lib.last_name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Metric Type</label>
                <select
                  className="form-select"
                  value={reportConfig.metric_type}
                  onChange={(e) => setReportConfig({ ...reportConfig, metric_type: e.target.value as 'issues' | 'returns' | 'both' })}
                >
                  <option value="both">Both (Issues & Returns)</option>
                  <option value="issues">Issues Only</option>
                  <option value="returns">Returns Only</option>
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Grouping</label>
                <select
                  className="form-select"
                  value={reportConfig.grouping}
                  onChange={(e) => setReportConfig({ ...reportConfig, grouping: e.target.value as 'daily' | 'weekly' | 'monthly' })}
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </div>
              <div className="form-group" style={{ display: 'flex', alignItems: 'flex-end' }}>
                <button
                  className="btn btn-primary"
                  onClick={handleGenerateReport}
                  disabled={loading}
                >
                  <FileText size={16} />
                  {loading ? 'Generating...' : 'Generate Report'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Report Results */}
        {report && (
          <>
            {/* Summary Cards */}
            <div className="metrics-grid mb-6">
              <div className="metric-card">
                <div className="metric-label">Total Issued</div>
                <div className="metric-value">{report.summary.total_issued}</div>
                <div className="text-sm text-gray-500">
                  Avg: {report.summary.avg_daily_issued}/day
                </div>
              </div>
              <div className="metric-card">
                <div className="metric-label">Total Returned</div>
                <div className="metric-value">{report.summary.total_returned}</div>
                <div className="text-sm text-gray-500">
                  Avg: {report.summary.avg_daily_returned}/day
                </div>
              </div>
              <div className="metric-card">
                <div className="metric-label">Total Transactions</div>
                <div className="metric-value">{report.summary.total_transactions}</div>
                <div className="text-sm text-gray-500">
                  Over {report.summary.period_days} days
                </div>
              </div>
            </div>

            {/* Report Table */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Report Data</h3>
                <span className="text-sm text-gray-500">
                  <Calendar size={14} style={{ display: 'inline', marginRight: '4px' }} />
                  Generated: {new Date(report.generated_at).toLocaleString()}
                </span>
              </div>
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      {reportConfig.metric_type !== 'returns' && <th className="text-right">Books Issued</th>}
                      {reportConfig.metric_type !== 'issues' && <th className="text-right">Books Returned</th>}
                      <th className="text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.rows.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="text-center text-gray-500">
                          No data for the selected period
                        </td>
                      </tr>
                    ) : (
                      report.rows.map((row, index) => (
                        <tr key={index}>
                          <td>{row.date}</td>
                          {reportConfig.metric_type !== 'returns' && (
                            <td className="text-right">{row.books_issued}</td>
                          )}
                          {reportConfig.metric_type !== 'issues' && (
                            <td className="text-right">{row.books_returned}</td>
                          )}
                          <td className="text-right font-medium">{row.total}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                  <tfoot>
                    <tr style={{ backgroundColor: 'var(--color-gray-50)' }}>
                      <td className="font-semibold">Total</td>
                      {reportConfig.metric_type !== 'returns' && (
                        <td className="text-right font-semibold">{report.summary.total_issued}</td>
                      )}
                      {reportConfig.metric_type !== 'issues' && (
                        <td className="text-right font-semibold">{report.summary.total_returned}</td>
                      )}
                      <td className="text-right font-semibold">{report.summary.total_transactions}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}

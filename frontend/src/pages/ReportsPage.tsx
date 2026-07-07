import React, { useState } from 'react';
import { generate_report } from '../api-client';
import type { ReportRequest, ReportResponse } from '../types';
import { REPORT_TYPE_OPTIONS, FORMAT_OPTIONS } from '../types';

export default function ReportsPage() {
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<ReportRequest>({
    report_type: 'monthly_summary',
    format: 'pdf',
    start_date: '',
    end_date: ''
  });
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [generatedReport, setGeneratedReport] = useState<ReportResponse | null>(null);

  const studentId = localStorage.getItem('student_id') || '';

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId) return;

    setLoading(true);
    try {
      const response = await generate_report(studentId, form);
      setGeneratedReport(response);
      setShowModal(false);
      setToast('Report generated successfully! Download link is available below.');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = (url: string) => {
    window.open(url, '_blank');
  };

  const reportTypeDescriptions = {
    monthly_summary: 'Overview of attendance statistics for a monthly period',
    detailed_attendance: 'Complete daily attendance records with all details',
    punctuality: 'Focus on late arrivals and punctuality metrics',
    absence: 'Detailed breakdown of absences and excused days'
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h1 className="page-title">Attendance Reports</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          Generate Report
        </button>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: '1rem' }}>Available Report Types</h3>
        <div style={{ display: 'grid', gap: '1rem' }}>
          {REPORT_TYPE_OPTIONS.map(type => (
            <div key={type} style={{ padding: '1rem', backgroundColor: 'var(--gray-50)', borderRadius: 'var(--border-radius)' }}>
              <div style={{ fontWeight: '600', marginBottom: '0.5rem', textTransform: 'capitalize' }}>
                {type.replace('_', ' ')}
              </div>
              <div style={{ color: 'var(--gray-600)', fontSize: '0.875rem' }}>
                {reportTypeDescriptions[type]}
              </div>
            </div>
          ))}
        </div>
      </div>

      {generatedReport && (
        <div className="card">
          <h3 style={{ marginBottom: '1rem' }}>Generated Report</h3>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', backgroundColor: 'var(--gray-50)', borderRadius: 'var(--border-radius)' }}>
            <div>
              <div style={{ fontWeight: '600', marginBottom: '0.25rem' }}>
                Report ID: {generatedReport.id}
              </div>
              <div style={{ color: 'var(--gray-600)', fontSize: '0.875rem' }}>
                Expires: {new Date(generatedReport.expires_at).toLocaleString()}
              </div>
            </div>
            <button 
              className="btn btn-primary"
              onClick={() => handleDownload(generatedReport.download_url)}
            >
              Download
            </button>
          </div>
        </div>
      )}

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Generate Report</h3>
              <button className="close-btn" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleGenerate}>
              <div className="form-group">
                <label className="form-label">Report Type</label>
                <select
                  className="select"
                  value={form.report_type}
                  onChange={(e) => setForm(prev => ({ ...prev, report_type: e.target.value as any }))}
                  required
                >
                  {REPORT_TYPE_OPTIONS.map(type => (
                    <option key={type} value={type}>
                      {type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Format</label>
                <div style={{ display: 'flex', gap: '1rem' }}>
                  {FORMAT_OPTIONS.map(format => (
                    <label key={format} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                      <input
                        type="radio"
                        name="format"
                        value={format}
                        checked={form.format === format}
                        onChange={(e) => setForm(prev => ({ ...prev, format: e.target.value as any }))}
                      />
                      {format.toUpperCase()}
                    </label>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Start Date (optional)</label>
                <input
                  type="date"
                  className="input"
                  value={form.start_date || ''}
                  onChange={(e) => setForm(prev => ({ ...prev, start_date: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label className="form-label">End Date (optional)</label>
                <input
                  type="date"
                  className="input"
                  value={form.end_date || ''}
                  onChange={(e) => setForm(prev => ({ ...prev, end_date: e.target.value }))}
                />
              </div>

              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? 'Generating...' : 'Generate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('error') || toast.includes('failed') ? 'error' : ''}`}>
          {toast}
          <button
            onClick={() => setToast(null)}
            style={{ marginLeft: '1rem', background: 'none', border: 'none', cursor: 'pointer' }}
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}
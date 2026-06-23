import { useState, useEffect } from 'react';
import { list_quality_reports, list_components, create_quality_report, update_quality_report, delete_quality_report } from '../api-client';
import type { QualityReportResponse, QualityReportCreate, QualityReportUpdate, QualityReportListParams, ComponentResponse, ReportType } from '../types';
import { REPORT_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function QualityReportsPage() {
  const [reports, setReports] = useState<QualityReportResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<QualityReportListParams>({});
  const [modalOpen, setModalOpen] = useState(false);
  const [editingReport, setEditingReport] = useState<QualityReportResponse | null>(null);
  const [form, setForm] = useState<QualityReportCreate>({
    component_id: '',
    report_date: new Date().toISOString().split('T')[0],
    report_type: 'weekly',
    code_coverage: 0,
    tests_passed: 0,
    tests_failed: 0
  });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async (params: QualityReportListParams) => {
    setLoading(true);
    try {
      const [reportData, compData] = await Promise.all([list_quality_reports(params), list_components({ page_size: 100 })]);
      setReports(reportData.items);
      setComponents(compData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openCreate = () => {
    setEditingReport(null);
    setForm({
      component_id: components[0]?.id ?? '',
      report_date: new Date().toISOString().split('T')[0],
      report_type: 'weekly',
      code_coverage: 0,
      tests_passed: 0,
      tests_failed: 0,
      security_vulnerabilities: 0
    });
    setModalOpen(true);
  };
  const openEdit = (report: QualityReportResponse) => {
    setEditingReport(report);
    setForm({
      component_id: report.component_id,
      report_date: report.report_date,
      report_type: report.report_type,
      code_coverage: report.code_coverage,
      tests_passed: report.tests_passed,
      tests_failed: report.tests_failed,
      security_vulnerabilities: report.security_vulnerabilities,
      performance_score: report.performance_score ?? undefined,
      notes: report.notes ?? undefined
    });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editingReport) {
        const updateData: QualityReportUpdate = {
          report_date: form.report_date,
          report_type: form.report_type,
          code_coverage: form.code_coverage,
          tests_passed: form.tests_passed,
          tests_failed: form.tests_failed,
          security_vulnerabilities: form.security_vulnerabilities,
          performance_score: form.performance_score,
          notes: form.notes
        };
        const updated = await update_quality_report(editingReport.id, updateData);
        setReports(prev => prev.map(r => r.id === updated.id ? updated : r));
        setToast('Report updated successfully');
      } else {
        const created = await create_quality_report(form);
        setReports(prev => [...prev, created]);
        setToast('Report created successfully');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this report?')) return;
    try {
      await delete_quality_report(id);
      setReports(prev => prev.filter(r => r.id !== id));
      setToast('Report deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleQualityGateFilter = (value: string) => {
    if (value === '') {
      setFilters(prev => ({ ...prev, passed_quality_gate: undefined }));
    } else {
      setFilters(prev => ({ ...prev, passed_quality_gate: value === 'true' }));
    }
  };
  const columns: Column<QualityReportResponse>[] = [
    { key: 'report_date', header: 'Date' },
    { key: 'component_name', header: 'Component' },
    { key: 'report_type', header: 'Type', render: (v) => String(v) },
    { key: 'code_coverage', header: 'Coverage', render: (v) => `${Number(v).toFixed(1)}%` },
    { key: 'tests_passed', header: 'Passed' },
    { key: 'tests_failed', header: 'Failed' },
    { key: 'security_vulnerabilities', header: 'Vulnerabilities' },
    {
      key: 'passed_quality_gate', header: 'Quality Gate', render: (v) => (
        <span className={`badge ${v ? 'badge-success' : 'badge-danger'}`}>{v ? '✓ Passed' : '✗ Failed'}</span>
      )
    },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Quality Reports</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Report</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Component</label>
          <select className="select" value={filters.component_id ?? ''} onChange={e => setFilters(prev => ({ ...prev, component_id: e.target.value || undefined }))}>
            <option value="">All Components</option>
            {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Report Type</label>
          <select className="select" value={filters.report_type ?? ''} onChange={e => setFilters(prev => ({ ...prev, report_type: e.target.value as ReportType || undefined }))}>
            <option value="">All Types</option>
            {REPORT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Quality Gate</label>
          <select className="select" value={filters.passed_quality_gate === undefined ? '' : String(filters.passed_quality_gate)} onChange={e => handleQualityGateFilter(e.target.value)}>
            <option value="">All</option>
            <option value="true">Passed</option>
            <option value="false">Failed</option>
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading reports...</div>
        ) : error ? (
          <div style={{ color: 'var(--danger)' }}>Error: {error}</div>
        ) : (
          <DataTable data={reports} columns={columns} keyExtractor={r => r.id} />
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingReport ? 'Edit Report' : 'Create Report'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Component</label>
                <select className="form-select" value={form.component_id} onChange={e => setForm(prev => ({ ...prev, component_id: e.target.value }))} disabled={!!editingReport}>
                  <option value="">Select a component</option>
                  {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Report Date</label>
                <input type="date" className="form-input" value={form.report_date} onChange={e => setForm(prev => ({ ...prev, report_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Report Type</label>
                <select className="form-select" value={form.report_type} onChange={e => setForm(prev => ({ ...prev, report_type: e.target.value as ReportType }))}>
                  {REPORT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Code Coverage (%)</label>
                <input type="number" min="0" max="100" step="0.1" className="form-input" value={form.code_coverage} onChange={e => setForm(prev => ({ ...prev, code_coverage: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Tests Passed</label>
                <input type="number" min="0" className="form-input" value={form.tests_passed} onChange={e => setForm(prev => ({ ...prev, tests_passed: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Tests Failed</label>
                <input type="number" min="0" className="form-input" value={form.tests_failed} onChange={e => setForm(prev => ({ ...prev, tests_failed: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Security Vulnerabilities</label>
                <input type="number" min="0" className="form-input" value={form.security_vulnerabilities ?? 0} onChange={e => setForm(prev => ({ ...prev, security_vulnerabilities: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Performance Score (%)</label>
                <input type="number" min="0" max="100" step="0.1" className="form-input" value={form.performance_score ?? ''} onChange={e => setForm(prev => ({ ...prev, performance_score: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes ?? ''} onChange={e => setForm(prev => ({ ...prev, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting || !form.component_id || !form.report_date}>
                {submitting ? 'Saving...' : (editingReport ? 'Update' : 'Create')}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
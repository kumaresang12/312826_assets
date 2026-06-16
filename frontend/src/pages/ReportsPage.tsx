import { useState, useEffect } from 'react';
import { list_reports, generate_report, delete_report, download_report, list_classes } from '../api-client';
import type { ReportResponse, ReportCreate, ReportListParams, ClassResponse, DownloadFormat } from '../types';
import { REPORT_TYPE_OPTIONS, REPORT_STATUS_OPTIONS, GRADE_LEVEL_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ReportsPage() {
  const [reports, setReports] = useState<ReportResponse[]>([]);
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ReportListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<ReportCreate>({
    report_type: 'daily_attendance',
    start_date: new Date().toISOString().split('T')[0],
    end_date: new Date().toISOString().split('T')[0],
    include_details: true
  });
  const [toast, setToast] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);
  useEffect(() => {
    loadData();
    loadClasses();
  }, [filters, page]);
  const loadData = async () => {
    setLoading(true);
    try {
      const data = await list_reports({ ...filters, page, page_size: 20 });
      setReports(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadClasses = async () => {
    try {
      const data = await list_classes({ page_size: 100 });
      setClasses(data.items);
    } catch (e) {
      console.error(e);
    }
  };
  const handleFilter = (key: keyof ReportListParams, value: string) => {
    setPage(1);
    setFilters(f => ({ ...f, [key]: value || undefined }));
  };
  const openCreate = () => {
    setForm({
      report_type: 'daily_attendance',
      start_date: new Date().toISOString().split('T')[0],
      end_date: new Date().toISOString().split('T')[0],
      include_details: true
    });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await generate_report(form);
      setToast('Report generation started');
      setShowModal(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this report?')) return;
    try {
      await delete_report(id);
      setToast('Report deleted successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDownload = async (id: string, format: DownloadFormat) => {
    setDownloading(`${id}-${format}`);
    try {
      const blob = await download_report(id, format);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `report-${id}.${format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setDownloading(null);
    }
  };
  const columns: Column<ReportResponse>[] = [
    { key: 'report_number', header: 'Report #' },
    { key: 'title', header: 'Title', render: v => v || '-' },
    { key: 'report_type', header: 'Type', render: v => String(v).replace('_', ' ') },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'start_date', header: 'Start Date' },
    { key: 'end_date', header: 'End Date' },
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        {row.status === 'completed' && (
          <>
            <button
              className="btn btn-sm btn-secondary"
              onClick={() => handleDownload(row.id, 'pdf')}
              disabled={downloading === `${row.id}-pdf`}
            >
              {downloading === `${row.id}-pdf` ? '...' : 'PDF'}
            </button>
            <button
              className="btn btn-sm btn-secondary"
              onClick={() => handleDownload(row.id, 'excel')}
              disabled={downloading === `${row.id}-excel`}
            >
              {downloading === `${row.id}-excel` ? '...' : 'Excel'}
            </button>
            <button
              className="btn btn-sm btn-secondary"
              onClick={() => handleDownload(row.id, 'csv')}
              disabled={downloading === `${row.id}-csv`}
            >
              {downloading === `${row.id}-csv` ? '...' : 'CSV'}
            </button>
          </>
        )}
        <button className="btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Reports</h1>
          <p className="page-subtitle">{total} reports total</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>+ Generate Report</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Report Type</label>
          <select className="input" onChange={e => handleFilter('report_type', e.target.value)}>
            <option value="">All Types</option>
            {REPORT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="input" onChange={e => handleFilter('status', e.target.value)}>
            <option value="">All Status</option>
            {REPORT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Start Date</label>
          <input type="date" className="input" onChange={e => handleFilter('start_date', e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">End Date</label>
          <input type="date" className="input" onChange={e => handleFilter('end_date', e.target.value)} />
        </div>
      </div>
      <DataTable data={reports} columns={columns} loading={loading} emptyMessage="No reports found. Generate your first report." />
      {totalPages > 1 && (
        <div className="pagination">
          <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
          <div className="pagination-controls">
            <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Generate Report</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Report Type</label>
                  <select className="form-input" required value={form.report_type} onChange={e => setForm(f => ({ ...f, report_type: e.target.value as ReportCreate['report_type'] }))}>
                    {REPORT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Title</label>
                  <input className="form-input" value={form.title || ''} onChange={e => setForm(f => ({ ...f, title: e.target.value || null }))} placeholder="Optional report title" />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">Start Date</label>
                    <input className="form-input" type="date" required value={form.start_date} onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">End Date</label>
                    <input className="form-input" type="date" required value={form.end_date} onChange={e => setForm(f => ({ ...f, end_date: e.target.value }))} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Class</label>
                    <select className="form-input" value={form.class_id || ''} onChange={e => setForm(f => ({ ...f, class_id: e.target.value || null }))}>
                      <option value="">All Classes</option>
                      {classes.map(c => <option key={c.id} value={c.id}>{c.class_name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Grade Level</label>
                    <select className="form-input" value={form.grade_level || ''} onChange={e => setForm(f => ({ ...f, grade_level: e.target.value as ReportCreate['grade_level'] || null }))}>
                      <option value="">All Grades</option>
                      {GRADE_LEVEL_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-checkbox">
                    <input type="checkbox" checked={form.include_details || false} onChange={e => setForm(f => ({ ...f, include_details: e.target.checked }))} />
                    Include detailed records
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Generate</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`} onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}
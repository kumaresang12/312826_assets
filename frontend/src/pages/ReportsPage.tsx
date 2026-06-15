import { useState, useEffect } from 'react';
import { list_reports, generate_report, delete_report, download_report, list_programs, list_cohorts } from '../api-client';
import type { ReportResponse, ReportCreate, ReportListParams, ProgramResponse, CohortResponse } from '../types';
import { REPORT_TYPE_OPTIONS, REPORT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ReportsPage() {
  const [data, setData] = useState<ReportResponse[]>([]);
  const [programs, setPrograms] = useState<ProgramResponse[]>([]);
  const [cohorts, setCohorts] = useState<CohortResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ReportListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ReportCreate>({ report_type: 'attendance_summary', parameters: {}, title: '', tenant_id: '' });
  const [toast, setToast] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);
  const load = async () => {
    setLoading(true);
    try {
      const [res, p, c] = await Promise.all([list_reports(filters), list_programs({ page_size: 100 }), list_cohorts({ page_size: 100 })]);
      setData(res.items); setTotal(res.total); setTotalPages(res.total_pages);
      setPrograms(p.items); setCohorts(c.items);
    } catch (e) { setToast((e as Error).message); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [filters]);
  const handleCreate = () => { setForm({ report_type: 'attendance_summary', parameters: {}, title: '', tenant_id: '' }); setModalOpen(true); };
  const handleDelete = async (item: ReportResponse) => { if (window.confirm('Delete this report?')) { try { await delete_report(item.id); setToast('Deleted'); load(); } catch (e) { setToast((e as Error).message); } } };
  const handleSubmit = async () => { try { await generate_report(form); setModalOpen(false); setToast('Report generation started'); load(); } catch (e) { setToast((e as Error).message); } };
  const handleDownload = async (item: ReportResponse) => { setDownloading(item.id); try { const blob = await download_report(item.id, 'pdf'); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = `report-${item.id}.pdf`; a.click(); URL.revokeObjectURL(url); } catch (e) { setToast((e as Error).message); } finally { setDownloading(null); } };
  const columns: Column<ReportResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'report_type', header: 'Type' },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${v === 'completed' ? 'green' : v === 'failed' ? 'red' : 'yellow'}`}>{String(v)}</span> },
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleString() },
  ];
  return (
    <div className="page">
      <div className="page-header"><h1>Reports</h1><button className="btn btn-primary" onClick={handleCreate}>+ Generate Report</button></div>
      <div className="filters">
        <select value={filters.report_type || ''} onChange={e => setFilters({ ...filters, report_type: e.target.value as ReportListParams['report_type'] || undefined, page: 1 })}><option value="">All Types</option>{REPORT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select>
        <select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as ReportListParams['status'] || undefined, page: 1 })}><option value="">All Statuses</option>{REPORT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select>
      </div>
      {loading ? <div className="loading">Loading...</div> : data.length === 0 ? <div className="empty-state">No reports found.</div> : <DataTable<ReportResponse> data={data} columns={columns} actions={row => (<>{row.status === 'completed' && <button className="btn btn-primary btn-sm" onClick={() => handleDownload(row)} disabled={downloading === row.id}>{downloading === row.id ? '...' : 'Download'}</button>}<button className="btn btn-danger btn-sm" onClick={() => handleDelete(row)}>Delete</button></>)} />}
      <div className="pagination">
        <span>Total: {total}</span>
        <button disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Prev</button>
        <span>Page {filters.page} of {totalPages}</span>
        <button disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>Generate Report</h2>
            <div className="form-group"><label>Title *</label><input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></div>
            <div className="form-group"><label>Type *</label><select value={form.report_type} onChange={e => setForm({ ...form, report_type: e.target.value as ReportCreate['report_type'] })}>{REPORT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
            <div className="form-group"><label>Program</label><select value={(form.parameters as Record<string, string>).program_id || ''} onChange={e => setForm({ ...form, parameters: { ...form.parameters, program_id: e.target.value || undefined } })}><option value="">All</option>{programs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
            <div className="form-group"><label>Cohort</label><select value={(form.parameters as Record<string, string>).cohort_id || ''} onChange={e => setForm({ ...form, parameters: { ...form.parameters, cohort_id: e.target.value || undefined } })}><option value="">All</option>{cohorts.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            <div className="form-group"><label>Tenant ID *</label><input value={form.tenant_id} onChange={e => setForm({ ...form, tenant_id: e.target.value })} /></div>
            <div className="modal-actions"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit}>Generate</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}
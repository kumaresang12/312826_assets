import { useState, useEffect } from 'react';
import { list_report_schedules, create_report_schedule, update_report_schedule, delete_report_schedule } from '../api-client';
import type { ReportScheduleResponse, ReportScheduleCreate, ReportScheduleListParams } from '../types';
import { REPORT_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ReportSchedulesPage() {
  const [data, setData] = useState<ReportScheduleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ReportScheduleListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<ReportScheduleResponse | null>(null);
  const [form, setForm] = useState<ReportScheduleCreate>({ name: '', report_type: 'attendance_summary', cron_expression: '0 8 * * 1', recipients: [], parameters: {}, tenant_id: '' });
  const [toast, setToast] = useState<string | null>(null);
  const load = async () => {
    setLoading(true);
    try {
      const res = await list_report_schedules(filters);
      setData(res.items); setTotal(res.total); setTotalPages(res.total_pages);
    } catch (e) { setToast((e as Error).message); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [filters]);
  const handleCreate = () => { setEditItem(null); setForm({ name: '', report_type: 'attendance_summary', cron_expression: '0 8 * * 1', recipients: [], parameters: {}, tenant_id: '' }); setModalOpen(true); };
  const handleEdit = (item: ReportScheduleResponse) => { setEditItem(item); setForm({ name: item.name, report_type: item.report_type, cron_expression: item.cron_expression, recipients: item.recipients, parameters: item.parameters, is_active: item.is_active, tenant_id: item.tenant_id }); setModalOpen(true); };
  const handleDelete = async (item: ReportScheduleResponse) => { if (window.confirm('Delete this schedule?')) { try { await delete_report_schedule(item.id); setToast('Deleted'); load(); } catch (e) { setToast((e as Error).message); } } };
  const handleSubmit = async () => { try { if (editItem) { await update_report_schedule(editItem.id, form); } else { await create_report_schedule(form); } setModalOpen(false); setToast('Saved'); load(); } catch (e) { setToast((e as Error).message); } };
  const columns: Column<ReportScheduleResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'report_type', header: 'Type' },
    { key: 'cron_expression', header: 'Schedule' },
    { key: 'is_active', header: 'Active', render: v => v ? 'Yes' : 'No' },
    { key: 'next_run_at', header: 'Next Run', render: v => v ? new Date(String(v)).toLocaleString() : '-' },
  ];
  return (
    <div className="page">
      <div className="page-header"><h1>Report Schedules</h1><button className="btn btn-primary" onClick={handleCreate}>+ New Schedule</button></div>
      <div className="filters">
        <select value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={e => setFilters({ ...filters, is_active: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 })}><option value="">All</option><option value="true">Active</option><option value="false">Inactive</option></select>
      </div>
      {loading ? <div className="loading">Loading...</div> : data.length === 0 ? <div className="empty-state">No schedules found.</div> : <DataTable<ReportScheduleResponse> data={data} columns={columns} onRowClick={handleEdit} actions={row => (<><button className="btn btn-secondary btn-sm" onClick={() => handleEdit(row)}>Edit</button><button className="btn btn-danger btn-sm" onClick={() => handleDelete(row)}>Delete</button></>)} />}
      <div className="pagination">
        <span>Total: {total}</span>
        <button disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Prev</button>
        <span>Page {filters.page} of {totalPages}</span>
        <button disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>{editItem ? 'Edit Schedule' : 'New Schedule'}</h2>
            <div className="form-group"><label>Name *</label><input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
            <div className="form-group"><label>Type *</label><select value={form.report_type} onChange={e => setForm({ ...form, report_type: e.target.value as ReportScheduleCreate['report_type'] })}>{REPORT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
            <div className="form-group"><label>Schedule (cron) *</label><input value={form.cron_expression} onChange={e => setForm({ ...form, cron_expression: e.target.value })} placeholder="0 8 * * 1" /></div>
            <div className="form-group"><label>Recipients (comma-separated emails)</label><input value={(form.recipients || []).join(', ')} onChange={e => setForm({ ...form, recipients: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })} /></div>
            <div className="form-group"><label>Tenant ID *</label><input value={form.tenant_id} onChange={e => setForm({ ...form, tenant_id: e.target.value })} /></div>
            <div className="form-group"><label><input type="checkbox" checked={form.is_active !== false} onChange={e => setForm({ ...form, is_active: e.target.checked })} /> Active</label></div>
            <div className="modal-actions"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}
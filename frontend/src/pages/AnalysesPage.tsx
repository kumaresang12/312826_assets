import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_analyses, create_analysis, update_analysis, delete_analysis, run_analysis, list_data_sources } from '../api-client';
import type { AnalysisResponse, AnalysisCreate, AnalysisListParams, DataSourceResponse } from '../types';
import { ANALYSIS_TYPE_OPTIONS, ANALYSIS_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function AnalysesPage() {
  const navigate = useNavigate();
  const [analyses, setAnalyses] = useState<AnalysisResponse[]>([]);
  const [dataSources, setDataSources] = useState<DataSourceResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<AnalysisListParams>({ page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editAnalysis, setEditAnalysis] = useState<AnalysisResponse | null>(null);
  const [form, setForm] = useState<AnalysisCreate>({ name: '', analysis_type: 'descriptive', data_source_id: '' });
  const [toast, setToast] = useState<string | null>(null);
  const [running, setRunning] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [a, ds] = await Promise.all([list_analyses(filters), list_data_sources({ page_size: 100 })]);
      setAnalyses(a.items);
      setTotal(a.total);
      setDataSources(ds.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  const handleCreate = async () => {
    try {
      await create_analysis(form);
      setToast('Analysis created');
      setModalOpen(false);
      setForm({ name: '', analysis_type: 'descriptive', data_source_id: '' });
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editAnalysis) return;
    try {
      await update_analysis(editAnalysis.id, { name: form.name, description: form.description });
      setToast('Analysis updated');
      setEditAnalysis(null);
      setModalOpen(false);
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this analysis?')) return;
    try {
      await delete_analysis(id);
      setToast('Deleted');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleRun = async (id: string) => {
    setRunning(id);
    try {
      await run_analysis(id);
      setToast('Analysis started');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setRunning(null); }
  };
  const columns: Column<AnalysisResponse>[] = [
    { key: 'name', header: 'Name', render: (_, row) => <span style={{ fontWeight: 500 }}>{row.name}</span> },
    { key: 'analysis_type', header: 'Type', render: v => <span className="tag">{String(v)}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'data_source_name', header: 'Data Source' },
    { key: 'insights_count', header: 'Insights' },
    { key: 'completed_at', header: 'Completed', render: v => v ? new Date(String(v)).toLocaleString() : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="action-btn" onClick={() => handleRun(row.id)} disabled={running === row.id || row.status === 'running'} title="Run">{running === row.id ? '...' : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="5 3 19 12 5 21 5 3"/></svg>}</button>
        <button className="action-btn" onClick={() => { setEditAnalysis(row); setForm({ name: row.name, description: row.description || '', analysis_type: row.analysis_type, data_source_id: row.data_source_id }); setModalOpen(true); }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
        <button className="action-btn danger" onClick={() => handleDelete(row.id)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
      </div>
    )}
  ];
  return (
    <>
      <div className="page-header">
        <div><h1 className="page-title">Analyses</h1><p className="page-subtitle">Data analysis and insights generation</p></div>
        <button className="btn btn-primary" onClick={() => { setEditAnalysis(null); setForm({ name: '', analysis_type: 'descriptive', data_source_id: dataSources[0]?.id || '' }); setModalOpen(true); }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Add Analysis
        </button>
      </div>
      <div className="filters">
        <div className="filter-group"><label className="filter-label">Search</label><input className="filter-input" placeholder="Search..." onChange={e => setFilters(f => ({ ...f, search: e.target.value, page: 1 }))} /></div>
        <div className="filter-group"><label className="filter-label">Type</label><select className="filter-input" value={filters.analysis_type || ''} onChange={e => setFilters(f => ({ ...f, analysis_type: e.target.value as AnalysisListParams['analysis_type'], page: 1 }))}><option value="">All</option>{ANALYSIS_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
        <div className="filter-group"><label className="filter-label">Status</label><select className="filter-input" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as AnalysisListParams['status'], page: 1 }))}><option value="">All</option>{ANALYSIS_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
        <div className="filter-group"><label className="filter-label">Data Source</label><select className="filter-input" value={filters.data_source_id || ''} onChange={e => setFilters(f => ({ ...f, data_source_id: e.target.value || undefined, page: 1 }))}><option value="">All</option>{dataSources.map(ds => <option key={ds.id} value={ds.id}>{ds.name}</option>)}</select></div>
      </div>
      <div className="card">
        <DataTable data={analyses} columns={columns} loading={loading} onRowClick={row => navigate(`/analyses/${row.id}`)} emptyMessage="No analyses found" />
        {total > 0 && (
          <div className="pagination">
            <div className="pagination-info">Showing {analyses.length} of {total}</div>
            <div className="pagination-controls">
              <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
              <span className="pagination-page">Page {filters.page}</span>
              <button className="pagination-btn" disabled={analyses.length < (filters.page_size || 20)} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editAnalysis ? 'Edit Analysis' : 'Create Analysis'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              {!editAnalysis && (
                <>
                  <div className="form-group">
                    <label className="form-label">Type *</label>
                    <select className="form-input" value={form.analysis_type} onChange={e => setForm(f => ({ ...f, analysis_type: e.target.value as AnalysisCreate['analysis_type'] }))}>
                      {ANALYSIS_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Data Source *</label>
                    <select className="form-input" value={form.data_source_id} onChange={e => setForm(f => ({ ...f, data_source_id: e.target.value }))}>
                      {dataSources.map(ds => <option key={ds.id} value={ds.id}>{ds.name}</option>)}
                    </select>
                  </div>
                </>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editAnalysis ? handleUpdate : handleCreate}>{editAnalysis ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </>
  );
}
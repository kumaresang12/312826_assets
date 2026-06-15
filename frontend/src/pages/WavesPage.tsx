import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { list_waves, create_wave, update_wave, delete_wave, get_wave, list_components } from '../api-client';
import type { WaveResponse, WaveCreateRequest, WaveUpdateRequest, WaveListParams, ComponentResponse } from '../types';
import { WAVE_STATUS_OPTIONS, MODULE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function WavesPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [items, setItems] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<WaveListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<WaveResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [detailWave, setDetailWave] = useState<WaveResponse | null>(null);
  const [waveComponents, setWaveComponents] = useState<ComponentResponse[]>([]);
  const [form, setForm] = useState<WaveCreateRequest>({ wave_number: 1, name: '', module: 'settings', start_week: 1, end_week: 4, component_count: 1 });
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_waves(filters);
      setItems(res.items);
      setError(null);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  const loadDetail = async (waveId: string) => {
    try {
      const [wave, comps] = await Promise.all([get_wave(waveId), list_components({ wave_id: waveId })]);
      setDetailWave(wave);
      setWaveComponents(comps.items);
    } catch (e) { setToast((e as Error).message); }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (id) loadDetail(id); else setDetailWave(null); }, [id]);
  const handleCreate = async () => {
    try {
      await create_wave(form);
      setShowModal(false);
      setForm({ wave_number: 1, name: '', module: 'settings', start_week: 1, end_week: 4, component_count: 1 });
      loadData();
      setToast('Wave created successfully');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      const updateData: WaveUpdateRequest = { name: form.name, description: form.description, start_week: form.start_week, end_week: form.end_week };
      await update_wave(editItem.id, updateData);
      setEditItem(null);
      setShowModal(false);
      loadData();
      if (id) loadDetail(id);
      setToast('Wave updated successfully');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (item: WaveResponse) => {
    if (!window.confirm(`Delete wave "${item.name}"?`)) return;
    try {
      await delete_wave(item.id);
      loadData();
      setToast('Wave deleted');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleStatusChange = async (item: WaveResponse, status: WaveResponse['status']) => {
    try {
      await update_wave(item.id, { status });
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const openEdit = (item: WaveResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditItem(item);
    setForm({ wave_number: item.wave_number, name: item.name, module: item.module, description: item.description || '', start_week: item.start_week, end_week: item.end_week, component_count: item.component_count, target_bundle_reduction_kb: item.target_bundle_reduction_kb || undefined, target_fcp_improvement_ms: item.target_fcp_improvement_ms || undefined, target_tti_improvement_ms: item.target_tti_improvement_ms || undefined });
    setShowModal(true);
  };
  const getStatusPill = (status: WaveResponse['status']) => {
    const colors: Record<string, string> = { planned: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', blocked: 'pill-red' };
    return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
  };
  const columns: Column<WaveResponse>[] = [
    { key: 'wave_number', header: '#', render: v => <strong>Wave {String(v)}</strong> },
    { key: 'name', header: 'Name' },
    { key: 'module', header: 'Module', render: v => <span className="pill pill-blue">{String(v)}</span> },
    { key: 'status', header: 'Status', render: (_, row) => (
      <select className="inline-select" value={row.status} onClick={e => e.stopPropagation()} onChange={e => handleStatusChange(row, e.target.value as WaveResponse['status'])}>
        {WAVE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
      </select>
    )},
    { key: 'component_count', header: 'Components', render: (_, row) => `${row.components_migrated}/${row.component_count}` },
    { key: 'progress_percentage', header: 'Progress', render: v => (
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <div className="progress-bar" style={{ width: '80px' }}><div className="progress-fill" style={{ width: `${Number(v)}%` }}></div></div>
        <span>{Number(v).toFixed(0)}%</span>
      </div>
    )},
    { key: 'start_week', header: 'Timeline', render: (_, row) => `Week ${row.start_week}-${row.end_week}` },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="btn btn-ghost btn-sm" onClick={e => openEdit(row, e)}>✏️</button>
        <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(row)}>🗑️</button>
      </div>
    )},
  ];
  const renderModal = () => (
    <div className="modal-overlay" onClick={() => { setShowModal(false); setEditItem(null); }}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">{editItem ? 'Edit Wave' : 'Create Wave'}</h3>
          <button className="modal-close" onClick={() => { setShowModal(false); setEditItem(null); }}>&times;</button>
        </div>
        <div className="modal-body">
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Wave Number <span className="required">*</span></label>
              <input type="number" className="input" min={1} max={6} value={form.wave_number} onChange={e => setForm({ ...form, wave_number: Number(e.target.value) })} disabled={!!editItem} />
            </div>
            <div className="form-group">
              <label className="form-label">Name <span className="required">*</span></label>
              <input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Module <span className="required">*</span></label>
              <select className="select" value={form.module} onChange={e => setForm({ ...form, module: e.target.value as typeof form.module })} disabled={!!editItem}>
                {MODULE_OPTIONS.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Component Count <span className="required">*</span></label>
              <input type="number" className="input" min={1} value={form.component_count} onChange={e => setForm({ ...form, component_count: Number(e.target.value) })} disabled={!!editItem} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Start Week <span className="required">*</span></label>
              <input type="number" className="input" min={1} max={24} value={form.start_week} onChange={e => setForm({ ...form, start_week: Number(e.target.value) })} />
            </div>
            <div className="form-group">
              <label className="form-label">End Week <span className="required">*</span></label>
              <input type="number" className="input" min={1} max={24} value={form.end_week} onChange={e => setForm({ ...form, end_week: Number(e.target.value) })} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea className="input textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Target Bundle Reduction (KB)</label>
              <input type="number" className="input" value={form.target_bundle_reduction_kb || ''} onChange={e => setForm({ ...form, target_bundle_reduction_kb: e.target.value ? Number(e.target.value) : undefined })} />
            </div>
            <div className="form-group">
              <label className="form-label">Target FCP Improvement (ms)</label>
              <input type="number" className="input" value={form.target_fcp_improvement_ms || ''} onChange={e => setForm({ ...form, target_fcp_improvement_ms: e.target.value ? Number(e.target.value) : undefined })} />
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={() => { setShowModal(false); setEditItem(null); }}>Cancel</button>
          <button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate}>{editItem ? 'Update' : 'Create'}</button>
        </div>
      </div>
    </div>
  );
  if (detailWave) {
    return (
      <div>
        <div className="page-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button className="btn btn-secondary" onClick={() => navigate('/waves')}>← Back</button>
            <h1 className="page-title">Wave {detailWave.wave_number}: {detailWave.name}</h1>
            {getStatusPill(detailWave.status)}
          </div>
          <button className="btn btn-primary" onClick={() => { setEditItem(detailWave); setForm({ wave_number: detailWave.wave_number, name: detailWave.name, module: detailWave.module, description: detailWave.description || '', start_week: detailWave.start_week, end_week: detailWave.end_week, component_count: detailWave.component_count }); setShowModal(true); }}>Edit Wave</button>
        </div>
        <div className="detail-grid" style={{ marginBottom: '24px' }}>
          <div className="detail-item"><div className="detail-label">Module</div><div className="detail-value">{detailWave.module}</div></div>
          <div className="detail-item"><div className="detail-label">Timeline</div><div className="detail-value">Week {detailWave.start_week} - {detailWave.end_week}</div></div>
          <div className="detail-item"><div className="detail-label">Progress</div><div className="detail-value">{detailWave.components_migrated} / {detailWave.component_count} ({detailWave.progress_percentage.toFixed(1)}%)</div></div>
          <div className="detail-item"><div className="detail-label">Bundle Reduction</div><div className="detail-value">{detailWave.actual_bundle_reduction_kb?.toFixed(1) || '-'} / {detailWave.target_bundle_reduction_kb?.toFixed(1) || '-'} KB</div></div>
          <div className="detail-item"><div className="detail-label">FCP Improvement</div><div className="detail-value">{detailWave.actual_fcp_improvement_ms?.toFixed(0) || '-'} / {detailWave.target_fcp_improvement_ms?.toFixed(0) || '-'} ms</div></div>
          <div className="detail-item"><div className="detail-label">TTI Improvement</div><div className="detail-value">{detailWave.actual_tti_improvement_ms?.toFixed(0) || '-'} / {detailWave.target_tti_improvement_ms?.toFixed(0) || '-'} ms</div></div>
        </div>
        {detailWave.description && <div className="card" style={{ marginBottom: '24px' }}><div className="card-body"><strong>Description:</strong> {detailWave.description}</div></div>}
        {detailWave.notes && <div className="card" style={{ marginBottom: '24px' }}><div className="card-body"><strong>Notes:</strong> {detailWave.notes}</div></div>}
        <div className="card">
          <div className="card-header"><h3 className="card-title">Components ({waveComponents.length})</h3></div>
          <div className="card-body">
            {waveComponents.length === 0 ? <div className="empty-state"><div className="empty-state-text">No components assigned to this wave</div></div> : (
              <div className="table-container">
                <table>
                  <thead><tr><th>Name</th><th>Status</th><th>Complexity</th><th>Assignee</th></tr></thead>
                  <tbody>
                    {waveComponents.map(c => (
                      <tr key={c.id} onClick={() => navigate(`/components/${c.id}`)}>
                        <td>{c.name}</td>
                        <td><span className={`pill ${c.status === 'migrated' || c.status === 'validated' ? 'pill-green' : c.status === 'in_progress' ? 'pill-blue' : c.status === 'failed' ? 'pill-red' : 'pill-gray'}`}>{c.status}</span></td>
                        <td><span className={`pill ${c.complexity === 'low' ? 'pill-green' : c.complexity === 'medium' ? 'pill-yellow' : c.complexity === 'high' ? 'pill-orange' : 'pill-red'}`}>{c.complexity}</span></td>
                        <td>{c.assigned_to_name || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
        {showModal && renderModal()}
        {toast && <div className="toast success">{toast}</div>}
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Waves</h1>
        <button className="btn btn-primary" onClick={() => { setEditItem(null); setForm({ wave_number: items.length + 1, name: '', module: 'settings', start_week: 1, end_week: 4, component_count: 1 }); setShowModal(true); }}>+ Add Wave</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as WaveListParams['status'] || undefined })}>
            <option value="">All Statuses</option>
            {WAVE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="toast error">{error}</div>}
      <div className="card">
        <DataTable data={items} columns={columns} onRowClick={row => navigate(`/waves/${row.id}`)} loading={loading} emptyMessage="No waves found" />
      </div>
      {showModal && renderModal()}
      {toast && <div className="toast success" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}
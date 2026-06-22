import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_wave, update_wave, list_applications } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { WaveResponse, WaveUpdate, ApplicationResponse } from '../types';
import { WAVE_STATUS_OPTIONS } from '../types';

function getStatusPill(status: string): string {
  const map: Record<string, string> = { planned: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', paused: 'pill-yellow' };
  return map[status] || 'pill-gray';
}
function getAppStatusPill(status: string): string {
  const map: Record<string, string> = { pending: 'pill-gray', in_progress: 'pill-blue', migrated: 'pill-green', failed: 'pill-red', rollback: 'pill-orange' };
  return map[status] || 'pill-gray';
}

export default function WaveDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [wave, setWave] = useState<WaveResponse | null>(null);
  const [apps, setApps] = useState<ApplicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [form, setForm] = useState<WaveUpdate>({});
  const navigate = useNavigate();

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [waveData, appData] = await Promise.all([get_wave(id), list_applications({ wave_id: id, page_size: 100 })]);
        setWave(waveData);
        setApps(appData.items);
        setForm({ name: waveData.name, description: waveData.description || '', start_date: waveData.start_date, end_date: waveData.end_date, status: waveData.status, priority: waveData.priority });
      } catch (e) { setToast((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);

  const handleUpdate = async () => {
    if (!id) return;
    try {
      const updated = await update_wave(id, form);
      setWave(updated);
      setShowEdit(false);
      setToast('Wave updated');
    } catch (e) { setToast((e as Error).message); }
  };

  const columns: Column<ApplicationResponse>[] = [
    { key: 'code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { key: 'database_type', header: 'Database', render: v => (v as string).replace('_', ' ') },
    { key: 'data_size_gb', header: 'Size (GB)', render: v => (v as number).toFixed(2) },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${getAppStatusPill(v as string)}`}>{(v as string).replace('_', ' ')}</span> }
  ];

  if (loading) return <div className="loading">Loading...</div>;
  if (!wave) return <div className="card">Wave not found</div>;

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">{wave.name}</h1>
          <span className={`pill ${getStatusPill(wave.status)}`}>{wave.status.replace('_', ' ')}</span>
        </div>
        <button className="btn btn-secondary" onClick={() => setShowEdit(true)}>Edit</button>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Start Date</div><div className="detail-value">{wave.start_date}</div></div>
          <div className="detail-item"><div className="detail-label">End Date</div><div className="detail-value">{wave.end_date}</div></div>
          <div className="detail-item"><div className="detail-label">Priority</div><div className="detail-value">{wave.priority}</div></div>
          <div className="detail-item"><div className="detail-label">Applications</div><div className="detail-value">{wave.application_count}</div></div>
          <div className="detail-item"><div className="detail-label">Total Data</div><div className="detail-value">{wave.total_data_size_gb.toFixed(2)} GB</div></div>
          <div className="detail-item">
            <div className="detail-label">Progress</div>
            <div className="detail-value">
              <div className="progress-bar" style={{ marginTop: '0.25rem' }}><div className="progress-fill" style={{ width: `${wave.progress_percent}%` }} /></div>
              <div className="progress-text">{wave.progress_percent}%</div>
            </div>
          </div>
        </div>
        {wave.description && <div style={{ marginTop: '1rem' }}><div className="detail-label">Description</div><p style={{ marginTop: '0.5rem' }}>{wave.description}</p></div>}
      </div>
      <div className="card">
        <h2 className="section-title">Applications in this Wave</h2>
        <DataTable data={apps} columns={columns} keyField="id" onRowClick={row => navigate(`/applications/${row.id}`)} />
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit Wave</h3><button className="modal-close" onClick={() => setShowEdit(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={form.name || ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Start Date</label><input className="form-input" type="date" value={form.start_date || ''} onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">End Date</label><input className="form-input" type="date" value={form.end_date || ''} onChange={e => setForm(f => ({ ...f, end_date: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status || ''} onChange={e => setForm(f => ({ ...f, status: e.target.value as typeof form.status }))}>{WAVE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Priority (1-10)</label><input className="form-input" type="number" min="1" max="10" value={form.priority || 5} onChange={e => setForm(f => ({ ...f, priority: Number(e.target.value) }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Update</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_wave, update_wave, list_applications } from '../api-client';
import type { WaveResponse, WaveUpdate, ApplicationResponse } from '../types';
import { WAVE_STATUS_OPTIONS } from '../types';
export default function WaveDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [wave, setWave] = useState<WaveResponse | null>(null);
  const [apps, setApps] = useState<ApplicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [editModal, setEditModal] = useState(false);
  const [form, setForm] = useState<WaveUpdate>({});
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [waveData, appsData] = await Promise.all([
          get_wave(id),
          list_applications({ wave_id: id, page_size: 100 })
        ]);
        setWave(waveData);
        setApps(appsData.items);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const openEdit = () => {
    if (!wave) return;
    setForm({ name: wave.name, description: wave.description || '', start_date: wave.start_date, end_date: wave.end_date, status: wave.status });
    setEditModal(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    try {
      const updated = await update_wave(id, form);
      setWave(updated);
      setEditModal(false);
      setToast('Wave updated');
    } catch (e) { setToast((e as Error).message); }
  };
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = { planned: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', on_hold: 'pill-yellow' };
    return colors[status] || 'pill-gray';
  };
  const getAppStatusPill = (status: string) => {
    const colors: Record<string, string> = { pending: 'pill-gray', in_progress: 'pill-blue', migrated: 'pill-green', validated: 'pill-teal', failed: 'pill-red' };
    return colors[status] || 'pill-gray';
  };
  if (loading) return <div className="loading">Loading wave...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!wave) return <div className="error">Wave not found</div>;
  return (
    <div>
      <button className="back-btn" onClick={() => navigate('/waves')}>← Back to Waves</button>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Wave {wave.wave_number}: {wave.name}</h3>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${getStatusPill(wave.status)}`}>{wave.status.replace('_', ' ')}</span></div></div>
          <div className="detail-item"><div className="detail-label">Start Date</div><div className="detail-value">{wave.start_date}</div></div>
          <div className="detail-item"><div className="detail-label">End Date</div><div className="detail-value">{wave.end_date}</div></div>
          <div className="detail-item"><div className="detail-label">Applications</div><div className="detail-value">{wave.application_count}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(wave.created_at).toLocaleDateString()}</div></div>
        </div>
        {wave.description && <div style={{ marginTop: '20px' }}><div className="detail-label">Description</div><p>{wave.description}</p></div>}
      </div>
      <div className="card">
        <div className="card-header"><h3 className="card-title">Applications in Wave</h3></div>
        {apps.length === 0 ? (
          <div className="empty-state"><p>No applications assigned to this wave</p></div>
        ) : (
          <div className="table-container">
            <table>
              <thead><tr><th>Code</th><th>Name</th><th>Database</th><th>Data (GB)</th><th>Status</th></tr></thead>
              <tbody>
                {apps.map(app => (
                  <tr key={app.id} onClick={() => navigate(`/applications/${app.id}`)} style={{ cursor: 'pointer' }}>
                    <td>{app.app_code}</td>
                    <td>{app.name}</td>
                    <td><span className={`badge badge-${app.database_type}`}>{app.database_type.replace('_', ' ')}</span></td>
                    <td>{app.data_volume_gb.toFixed(2)}</td>
                    <td><span className={`pill ${getAppStatusPill(app.status)}`}>{app.status.replace('_', ' ')}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3>Edit Wave</h3><button className="modal-close" onClick={() => setEditModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={form.name || ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Start Date</label><input type="date" className="form-input" value={form.start_date || ''} onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">End Date</label><input type="date" className="form-input" value={form.end_date || ''} onChange={e => setForm(f => ({ ...f, end_date: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status || ''} onChange={e => setForm(f => ({ ...f, status: e.target.value as WaveUpdate['status'] }))}>{WAVE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Save</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}
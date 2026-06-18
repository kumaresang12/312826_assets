import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_wave, update_wave } from '../api-client';
import type { WaveDetail, WaveUpdate, WaveStatus, Application } from '../types';
import { WAVE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

function getWaveStatusPill(s: string) {
  const map: Record<string, string> = { planned: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', on_hold: 'pill-yellow' };
  return <span className={`pill ${map[s] || 'pill-gray'}`}>{s.replace('_', ' ')}</span>;
}

function getAppStatusPill(s: string) {
  const map: Record<string, string> = { pending: 'pill-gray', in_progress: 'pill-blue', migrated: 'pill-green', failed: 'pill-red', rolled_back: 'pill-yellow' };
  return <span className={`pill ${map[s] || 'pill-gray'}`}>{s.replace('_', ' ')}</span>;
}

function getCriticalityPill(c: string) {
  const map: Record<string, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red' };
  return <span className={`pill ${map[c] || 'pill-gray'}`}>{c}</span>;
}

export default function WaveDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [wave, setWave] = useState<WaveDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<WaveUpdate>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_wave(id);
        setWave(data);
      } catch (e) {
        setToast((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const openEdit = () => {
    if (!wave) return;
    setEditForm({
      name: wave.name,
      description: wave.description || '',
      start_date: wave.start_date,
      end_date: wave.end_date,
      status: wave.status,
    });
    setShowEdit(true);
  };

  const handleUpdate = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await update_wave(id, editForm);
      const updated = await get_wave(id);
      setWave(updated);
      setShowEdit(false);
      setToast('Wave updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const appColumns: Column<Application>[] = [
    { key: 'name', header: 'Name' },
    { key: 'criticality', header: 'Criticality', render: (v) => getCriticalityPill(v as string) },
    { key: 'status', header: 'Status', render: (v) => getAppStatusPill(v as string) },
    { key: 'team_owner', header: 'Team', render: (v) => v || '-' },
  ];

  if (loading) return <div className="loading">Loading...</div>;
  if (!wave) return <div className="card">Wave not found</div>;

  return (
    <div>
      <div className="detail-header">
        <div>
          <h2>{wave.name}</h2>
          <div style={{ marginTop: 8 }}>{getWaveStatusPill(wave.status)}</div>
        </div>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-secondary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="label">Description</div>
            <div className="value">{wave.description || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="label">Applications</div>
            <div className="value">{wave.application_count}</div>
          </div>
          <div className="detail-item">
            <div className="label">Start Date</div>
            <div className="value">{new Date(wave.start_date).toLocaleDateString()}</div>
          </div>
          <div className="detail-item">
            <div className="label">End Date</div>
            <div className="value">{new Date(wave.end_date).toLocaleDateString()}</div>
          </div>
          <div className="detail-item">
            <div className="label">Created</div>
            <div className="value">{new Date(wave.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="label">Updated</div>
            <div className="value">{new Date(wave.updated_at).toLocaleString()}</div>
          </div>
        </div>
      </div>
      <h3 className="section-title">Assigned Applications</h3>
      <div className="card">
        {wave.applications.length === 0 ? (
          <div className="empty-state">
            <p>No applications assigned to this wave</p>
            <button className="btn btn-primary" onClick={() => navigate('/applications')}>Go to Applications</button>
          </div>
        ) : (
          <DataTable data={wave.applications} columns={appColumns} onRowClick={(row) => navigate(`/applications/${row.id}`)} />
        )}
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Edit Wave</h3>
              <button onClick={() => setShowEdit(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Name</label>
                <input type="text" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Start Date</label>
                <input type="date" value={editForm.start_date || ''} onChange={e => setEditForm(f => ({ ...f, start_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>End Date</label>
                <input type="date" value={editForm.end_date || ''} onChange={e => setEditForm(f => ({ ...f, end_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Status</label>
                <select value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as WaveStatus }))}>
                  {WAVE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.toLowerCase().includes('error') ? 'error' : 'success'}`}>{toast}</div>}
    </div>
  );
}
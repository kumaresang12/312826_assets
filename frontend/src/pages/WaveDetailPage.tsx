import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_wave, update_wave } from '../api-client';
import type { WaveResponse, WaveUpdate, WaveStatus } from '../types';
import { WAVE_STATUS_OPTIONS } from '../types';

const statusColors: Record<WaveStatus, string> = {
  planned: 'pill-gray',
  in_progress: 'pill-blue',
  completed: 'pill-green',
  cancelled: 'pill-red'
};

export default function WaveDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [wave, setWave] = useState<WaveResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<WaveUpdate>({});

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_wave(id);
        setWave(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const openEdit = () => {
    if (!wave) return;
    setEditForm({
      name: wave.name,
      description: wave.description || '',
      sequence_order: wave.sequence_order,
      start_date: wave.start_date,
      end_date: wave.end_date,
      status: wave.status
    });
    setEditOpen(true);
  };

  const handleEdit = async () => {
    if (!id) return;
    try {
      const updated = await update_wave(id, editForm);
      setWave(updated);
      setEditOpen(false);
      setToast('Wave updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  if (loading) {
    return <div className="loading"><div className="spinner"></div>Loading...</div>;
  }

  if (error || !wave) {
    return <div className="card card-body" style={{ color: 'var(--danger)' }}>Error: {error || 'Wave not found'}</div>;
  }

  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{wave.name}</h1>
          <div style={{ marginTop: '0.5rem' }}>
            <span className={`pill ${statusColors[wave.status]}`}>{wave.status.replace('_', ' ')}</span>
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-field">
              <div className="detail-label">Sequence Order</div>
              <div className="detail-value">{wave.sequence_order}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Application Count</div>
              <div className="detail-value">{wave.application_count}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Start Date</div>
              <div className="detail-value">{wave.start_date}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">End Date</div>
              <div className="detail-value">{wave.end_date || '-'}</div>
            </div>
            <div className="detail-field" style={{ gridColumn: '1 / -1' }}>
              <div className="detail-label">Description</div>
              <div className="detail-value">{wave.description || '-'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Created At</div>
              <div className="detail-value">{new Date(wave.created_at).toLocaleString()}</div>
            </div>
            <div className="detail-field">
              <div className="detail-label">Updated At</div>
              <div className="detail-value">{new Date(wave.updated_at).toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>
      {editOpen && (
        <div className="modal-overlay" onClick={() => setEditOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Wave</h3>
              <button className="modal-close" onClick={() => setEditOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-control" value={editForm.name || ''} onChange={e => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-control" value={editForm.description || ''} onChange={e => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Sequence Order</label>
                <input type="number" min="1" className="form-control" value={editForm.sequence_order || 1} onChange={e => setEditForm({ ...editForm, sequence_order: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Start Date</label>
                <input type="date" className="form-control" value={editForm.start_date || ''} onChange={e => setEditForm({ ...editForm, start_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">End Date</label>
                <input type="date" className="form-control" value={editForm.end_date || ''} onChange={e => setEditForm({ ...editForm, end_date: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-control" value={editForm.status || 'planned'} onChange={e => setEditForm({ ...editForm, status: e.target.value as WaveStatus })}>
                  {WAVE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}
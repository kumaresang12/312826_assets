import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_wave, update_wave } from '../api-client';
import type { WaveResponse, WaveUpdate, WaveStatus } from '../types';
import { WAVE_STATUS_OPTIONS } from '../types';
export default function WaveDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [wave, setWave] = useState<WaveResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<WaveUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_wave(id);
        setWave(data);
      } catch (e) {
        showToast((e as Error).message, 'error');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const openEditModal = () => {
    if (!wave) return;
    setForm({
      name: wave.name,
      description: wave.description || '',
      sequence_order: wave.sequence_order,
      start_date: wave.start_date,
      end_date: wave.end_date,
      status: wave.status,
    });
    setShowModal(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_wave(id, form);
      setWave(updated);
      showToast('Wave updated', 'success');
      setShowModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const getStatusClass = (status: string) => {
    switch (status) {
      case 'planned': return 'pill-gray';
      case 'active': return 'pill-blue';
      case 'completed': return 'pill-green';
      case 'cancelled': return 'pill-red';
      default: return 'pill-gray';
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!wave) return <div className="card">Wave not found</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">
          <span className="wave-badge" style={{ marginRight: '0.75rem' }}>{wave.sequence_order}</span>
          {wave.name}
        </h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-secondary" onClick={openEditModal}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value">
              <span className={`pill ${getStatusClass(wave.status)}`}>{wave.status}</span>
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Sequence Order</div>
            <div className="detail-value">Wave {wave.sequence_order}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Start Date</div>
            <div className="detail-value">{new Date(wave.start_date).toLocaleDateString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">End Date</div>
            <div className="detail-value">{new Date(wave.end_date).toLocaleDateString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Applications</div>
            <div className="detail-value">{wave.application_count} assigned</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(wave.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{new Date(wave.updated_at).toLocaleString()}</div>
          </div>
        </div>
        {wave.description && (
          <div style={{ marginTop: '1.5rem' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value">{wave.description}</div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Wave</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Sequence Order</label>
                <input type="number" className="form-input" min={1} value={form.sequence_order || 1} onChange={(e) => setForm({ ...form, sequence_order: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Start Date</label>
                <input type="date" className="form-input" value={form.start_date || ''} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">End Date</label>
                <input type="date" className="form-input" value={form.end_date || ''} onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || ''} onChange={(e) => setForm({ ...form, status: e.target.value as WaveStatus })}>
                  {WAVE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>
                {submitting ? 'Saving...' : 'Update'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}
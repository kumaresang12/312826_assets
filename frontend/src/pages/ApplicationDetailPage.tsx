import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_application, update_application, list_waves } from '../api-client';
import type { ApplicationResponse, ApplicationUpdate, WaveResponse, WaveStatus, ApplicationStatus } from '../types';
import { APPLICATION_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

function getStatusPillClass(status: ApplicationStatus): string {
  switch (status) {
    case 'not_started': return 'pill pill-gray';
    case 'in_progress': return 'pill pill-blue';
    case 'completed': return 'pill pill-green';
    case 'on_hold': return 'pill pill-yellow';
    default: return 'pill pill-gray';
  }
}

function getWaveStatusPillClass(status: WaveStatus): string {
  switch (status) {
    case 'planned': return 'pill pill-gray';
    case 'in_progress': return 'pill pill-blue';
    case 'completed': return 'pill pill-green';
    case 'blocked': return 'pill pill-red';
    default: return 'pill pill-gray';
  }
}

export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<ApplicationResponse | null>(null);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [form, setForm] = useState<ApplicationUpdate>({});

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [appData, wavesData] = await Promise.all([
          get_application(id),
          list_waves({ application_id: id })
        ]);
        setApp(appData);
        setWaves(wavesData.items);
        setForm({
          name: appData.name,
          description: appData.description,
          status: appData.status,
          target_completion_date: appData.target_completion_date,
          tech_lead: appData.tech_lead
        });
      } catch (e) {
        setToast((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const handleUpdate = async () => {
    if (!id) return;
    try {
      const updated = await update_application(id, form);
      setApp(updated);
      setEditModalOpen(false);
      setToast('Application updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const waveColumns: Column<WaveResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'wave_number', header: 'Wave #' },
    {
      key: 'status',
      header: 'Status',
      render: (v) => <span className={getWaveStatusPillClass(v as WaveStatus)}>{v}</span>
    },
    { key: 'rollout_percentage', header: 'Rollout %', render: (v) => `${v}%` },
    { key: 'start_date', header: 'Start Date', render: (v) => v || '-' },
    { key: 'end_date', header: 'End Date', render: (v) => v || '-' },
    { key: 'total_tasks', header: 'Tasks' },
    { key: 'completed_tasks', header: 'Completed' }
  ];

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  if (loading) return <div className="loading">Loading...</div>;
  if (!app) return <div className="empty-state"><p>Application not found</p></div>;

  return (
    <div>
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{app.name}</h1>
          <p className="detail-meta">Created: {new Date(app.created_at).toLocaleDateString()}</p>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={() => setEditModalOpen(true)}>Edit</button>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value">
                <span className={getStatusPillClass(app.status)}>{app.status}</span>
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Progress</div>
              <div className="detail-value">
                <div className="progress-wrapper">
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${app.progress_percent}%` }} />
                  </div>
                  <span className="progress-text">{app.progress_percent}%</span>
                </div>
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Tech Lead</div>
              <div className="detail-value">{app.tech_lead || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Target Date</div>
              <div className="detail-value">{app.target_completion_date || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Total Waves</div>
              <div className="detail-value">{app.total_waves}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Completed Waves</div>
              <div className="detail-value">{app.completed_waves}</div>
            </div>
          </div>
          <div className="detail-item" style={{ marginTop: '1rem' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value">{app.description}</div>
          </div>
        </div>
      </div>

      <h3 className="section-title">Waves</h3>
      <div className="card">
        <DataTable
          data={waves}
          columns={waveColumns}
          onRowClick={() => navigate(`/waves?application_id=${id}`)}
          emptyMessage="No waves found for this application."
        />
      </div>

      {editModalOpen && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Application</h2>
              <button className="modal-close" onClick={() => setEditModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.name || ''}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={form.description || ''}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={form.status || ''}
                  onChange={e => setForm(f => ({ ...f, status: e.target.value as ApplicationStatus }))}
                >
                  {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Target Completion Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={form.target_completion_date || ''}
                  onChange={e => setForm(f => ({ ...f, target_completion_date: e.target.value || null }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Tech Lead</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.tech_lead || ''}
                  onChange={e => setForm(f => ({ ...f, tech_lead: e.target.value || null }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Update</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
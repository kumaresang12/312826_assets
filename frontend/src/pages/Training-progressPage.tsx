import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_training_progress, create_training_progress, update_training_progress, get_team_members, get_training_modules } from '../api-client';
import type { TrainingProgressResponse, TrainingProgressCreateRequest, TeamMemberResponse, TrainingModuleResponse } from '../types';
import { TRAINING_PROGRESS_STATUS_OPTIONS } from '../types';

const statusColors: Record<string, string> = { not_started: 'badge-gray', in_progress: 'badge-blue', completed: 'badge-green' };

function TrainingProgressPage() {
  const [data, setData] = useState<TrainingProgressResponse[]>([]);
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [modules, setModules] = useState<TrainingModuleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<TrainingProgressCreateRequest>({ member_id: '', module_id: '' });
  const [toast, setToast] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const [progressRes, membersRes, modulesRes] = await Promise.all([
        get_training_progress({ status: statusFilter || undefined, page }),
        get_team_members(),
        get_training_modules()
      ]);
      setData(progressRes.items);
      setTotalPages(progressRes.total_pages);
      setMembers(membersRes.items);
      setModules(modulesRes);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [statusFilter, page]);

  const handleEnroll = async () => {
    try {
      const created = await create_training_progress(form);
      setData([...data, created]);
      setToast('Enrolled successfully');
      setModalOpen(false);
      setForm({ member_id: '', module_id: '' });
    } catch (e) { setToast((e as Error).message); }
  };

  const handleStatusChange = async (item: TrainingProgressResponse, status: typeof TRAINING_PROGRESS_STATUS_OPTIONS[number]) => {
    try {
      const updated = await update_training_progress(item.id, { status });
      setData(data.map(d => d.id === updated.id ? updated : d));
      setToast('Status updated');
    } catch (e) { setToast((e as Error).message); }
  };

  const getMemberName = (id: string) => members.find(m => m.id === id)?.name || id;
  const getModuleName = (id: string) => modules.find(m => m.id === id)?.name || id;

  const columns: Column<TrainingProgressResponse>[] = [
    { key: 'member_id', header: 'Team Member', render: (v) => getMemberName(v as string) },
    { key: 'module_id', header: 'Module', render: (v) => getModuleName(v as string) },
    { key: 'status', header: 'Status', render: (v, row) => (
      <select value={v as string} onChange={e => handleStatusChange(row, e.target.value as typeof TRAINING_PROGRESS_STATUS_OPTIONS[number])} className={`badge ${statusColors[v as string] || ''}`}>
        {TRAINING_PROGRESS_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
      </select>
    )},
    { key: 'started_at', header: 'Started', render: (v) => v ? new Date(v as string).toLocaleDateString() : '-' },
    { key: 'completed_at', header: 'Completed', render: (v) => v ? new Date(v as string).toLocaleDateString() : '-' }
  ];

  return (
    <div className="page">
      <div className="page-header">
        <h1>Training Progress</h1>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}>+ Enroll Member</button>
      </div>
      <div className="filters">
        <select value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }}>
          <option value="">All Statuses</option>
          {TRAINING_PROGRESS_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      {loading ? <div className="loading">Loading...</div> : data.length === 0 ? <div className="empty-state">No training progress found.</div> : (
        <>
          <DataTable<TrainingProgressResponse> data={data} columns={columns} />
          <div className="pagination">
            <button disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <span>Page {page} of {totalPages}</span>
            <button disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>Enroll Member in Module</h2>
            <div className="form-group">
              <label>Team Member *</label>
              <select value={form.member_id} onChange={e => setForm({ ...form, member_id: e.target.value })} required>
                <option value="">Select member</option>
                {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Training Module *</label>
              <select value={form.module_id} onChange={e => setForm({ ...form, module_id: e.target.value })} required>
                <option value="">Select module</option>
                {modules.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
            <div className="modal-actions">
              <button className="btn" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEnroll} disabled={!form.member_id || !form.module_id}>Enroll</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}

export default TrainingProgressPage;
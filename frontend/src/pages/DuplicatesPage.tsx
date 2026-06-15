import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_duplicate_students, merge_students } from '../api-client';
import type { DuplicateStudentGroup, MergeStudentsRequest } from '../types';

export default function DuplicatesPage() {
  const navigate = useNavigate();
  const [duplicates, setDuplicates] = useState<DuplicateStudentGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [showMergeModal, setShowMergeModal] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<DuplicateStudentGroup | null>(null);
  const [primaryId, setPrimaryId] = useState<string>('');
  const [toast, setToast] = useState<string | null>(null);

  const loadDuplicates = async () => {
    setLoading(true);
    try {
      const res = await list_duplicate_students();
      setDuplicates(res.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadDuplicates(); }, []);

  const handleMerge = async () => {
    if (!selectedGroup || !primaryId) return;
    try {
      const secondaryIds = selectedGroup.students.filter(s => s.id !== primaryId).map(s => s.id);
      const req: MergeStudentsRequest = { primary_student_id: primaryId, secondary_student_ids: secondaryIds };
      await merge_students(req);
      setToast('Students merged successfully');
      setShowMergeModal(false);
      loadDuplicates();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  if (loading) {
    return <div className="loading-container"><div className="loading-spinner" /></div>;
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Duplicate Students</h1>
          <p className="page-subtitle">{duplicates.length} potential duplicate groups found</p>
        </div>
        <div className="flex gap-1">
          <button className="btn btn-secondary" onClick={loadDuplicates}>🔄 Refresh</button>
          <button className="btn btn-secondary" onClick={() => navigate('/students')}>← Back to Students</button>
        </div>
      </div>

      {duplicates.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-icon">✓</div>
            <h3 className="empty-title">No Duplicates Found</h3>
            <p className="empty-text">All student records appear to be unique.</p>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-1">
          {duplicates.map((group, i) => (
            <div key={i} className="card">
              <div className="card-header">
                <div>
                  <span className="card-title">Duplicate Group {i + 1}</span>
                  <span className="text-muted text-sm" style={{ marginLeft: '8px' }}>
                    {group.match_reason} (Score: {(group.match_score * 100).toFixed(0)}%)
                  </span>
                </div>
                <div className="flex gap-1">
                  <button className="btn btn-primary btn-sm" onClick={() => { setSelectedGroup(group); setPrimaryId(group.students[0]?.id || ''); setShowMergeModal(true); }}>
                    Merge
                  </button>
                </div>
              </div>
              <div className="card-body">
                <div className="data-table-container">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Name</th>
                        <th>DOB</th>
                        <th>Grade</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {group.students.map(s => (
                        <tr key={s.id}>
                          <td>{s.student_id_number}</td>
                          <td>{s.full_name}</td>
                          <td>{s.date_of_birth}</td>
                          <td>{s.grade_level}</td>
                          <td><span className={`badge ${s.status === 'active' ? 'badge-green' : 'badge-gray'}`}>{s.status}</span></td>
                          <td>
                            <button className="btn btn-ghost btn-sm" onClick={() => window.open(`/students/${s.id}`, '_blank')}>View</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showMergeModal && selectedGroup && (
        <div className="modal-overlay" onClick={() => setShowMergeModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Merge Students</h2>
              <button className="modal-close" onClick={() => setShowMergeModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <p className="mb-2">Select the primary record to keep. Other records will be merged into it.</p>
              <div className="form-group">
                <label className="form-label">Primary Record</label>
                <select className="form-select" value={primaryId} onChange={e => setPrimaryId(e.target.value)}>
                  {selectedGroup.students.map(s => (
                    <option key={s.id} value={s.id}>{s.full_name} ({s.student_id_number})</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowMergeModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleMerge}>Merge Records</button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`} onClick={() => setToast(null)}>
          {toast}
        </div>
      )}
    </div>
  );
}
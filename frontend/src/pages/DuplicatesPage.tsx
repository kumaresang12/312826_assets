import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_duplicate_students, merge_students } from '../api-client';
import type { DuplicateGroup, StudentResponse } from '../types';

export default function DuplicatesPage() {
  const navigate = useNavigate();
  const [groups, setGroups] = useState<DuplicateGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [showMergeModal, setShowMergeModal] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<DuplicateGroup | null>(null);
  const [primaryId, setPrimaryId] = useState<string>('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [dismissed, setDismissed] = useState<Set<number>>(new Set());

  const loadDuplicates = async () => {
    setLoading(true);
    try {
      const data = await list_duplicate_students();
      setGroups(data.items);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadDuplicates(); }, []);

  const handleMerge = (group: DuplicateGroup) => {
    setSelectedGroup(group);
    setPrimaryId(group.students[0]?.id || '');
    setShowMergeModal(true);
  };

  const handleSubmitMerge = async () => {
    if (!selectedGroup || !primaryId) return;
    try {
      const mergeIds = selectedGroup.students.filter(s => s.id !== primaryId).map(s => s.id);
      const merged = await merge_students({ primary_student_id: primaryId, merge_student_ids: mergeIds });
      setToast({ message: 'Students merged successfully', type: 'success' });
      setShowMergeModal(false);
      navigate(`/students/${merged.id}`);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };

  const handleDismiss = (index: number) => {
    setDismissed(prev => new Set(prev).add(index));
  };

  const visibleGroups = groups.filter((_, i) => !dismissed.has(i));

  if (loading) return <div className="loading-spinner" />;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Duplicate Detection</h1>
        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn btn-secondary" onClick={loadDuplicates}>🔄 Refresh</button>
          <button className="btn btn-secondary" onClick={() => navigate('/students')}>← Back</button>
        </div>
      </div>

      {visibleGroups.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">✨</div>
          <div className="empty-state-title">No Duplicates Found</div>
          <p className="empty-state-desc">All student records appear to be unique.</p>
        </div>
      ) : (
        visibleGroups.map((group, i) => (
          <div key={i} className="card" style={{ marginBottom: 16 }}>
            <div className="card-header">
              <div>
                <h3 className="card-title">Potential Duplicate Group</h3>
                <div style={{ fontSize: 13, color: 'var(--color-text-muted)', marginTop: 4 }}>
                  Match: {(group.match_score * 100).toFixed(0)}% • {group.match_reason}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-secondary btn-sm" onClick={() => handleDismiss(i)}>Ignore</button>
                <button className="btn btn-primary btn-sm" onClick={() => handleMerge(group)}>Merge</button>
              </div>
            </div>
            <div className="table-container">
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
                  {group.students.map((student: StudentResponse) => (
                    <tr key={student.id}>
                      <td>{student.student_id_number}</td>
                      <td>{student.full_name}</td>
                      <td>{student.date_of_birth}</td>
                      <td>{student.grade_level}</td>
                      <td><span className={`pill ${student.status === 'active' ? 'green' : 'gray'}`}>{student.status}</span></td>
                      <td>
                        <button className="action-btn" onClick={() => navigate(`/students/${student.id}`)}>👁️</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))
      )}

      {showMergeModal && selectedGroup && (
        <div className="modal-overlay" onClick={() => setShowMergeModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Merge Students</h2>
              <button className="modal-close" onClick={() => setShowMergeModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: 16, color: 'var(--color-text-secondary)' }}>
                Select the primary record. Other records will be merged into it.
              </p>
              {selectedGroup.students.map(student => (
                <label key={student.id} className="form-checkbox" style={{ padding: 16, background: primaryId === student.id ? 'var(--color-accent-primary)20' : 'var(--color-bg-tertiary)', borderRadius: 'var(--radius-md)', marginBottom: 8, border: primaryId === student.id ? '2px solid var(--color-accent-primary)' : '2px solid transparent' }}>
                  <input type="radio" name="primary" value={student.id} checked={primaryId === student.id} onChange={(e) => setPrimaryId(e.target.value)} />
                  <div>
                    <div style={{ fontWeight: 500 }}>{student.full_name}</div>
                    <div style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>
                      {student.student_id_number} • {student.grade_level} • {student.status}
                    </div>
                  </div>
                </label>
              ))}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowMergeModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmitMerge}>Merge Records</button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.type}`} onClick={() => setToast(null)}>{toast.message}</div>
      )}
    </div>
  );
}
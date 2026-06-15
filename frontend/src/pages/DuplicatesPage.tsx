import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_duplicate_students } from '../api-client';
import type { DuplicateGroup } from '../types';

export default function DuplicatesPage() {
  const navigate = useNavigate();
  const [duplicates, setDuplicates] = useState<DuplicateGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await list_duplicate_students(page, 10);
        setDuplicates(res.items);
        setTotal(res.total);
      } catch {
        setDuplicates([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [page]);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Duplicate Detection</h1>
        <p className="page-subtitle">Review and merge potential duplicate student records</p>
      </div>
      <button className="btn btn-secondary" onClick={() => navigate('/students')} style={{ marginBottom: 20 }}>← Back to Students</button>
      {loading ? <div className="loading-spinner"><div className="spinner"></div></div> : duplicates.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-icon">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} width={32} height={32}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </div>
            <div className="empty-title">No duplicates found</div>
            <div className="empty-text">All student records appear to be unique.</div>
          </div>
        </div>
      ) : (
        <div>
          {duplicates.map((group) => (
            <div className="card" key={group.group_id} style={{ marginBottom: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div>
                  <span className="pill pill-warning" style={{ marginRight: 8 }}>{group.match_score.toFixed(0)}% match</span>
                  <span style={{ color: 'var(--color-text-muted)', fontSize: 13 }}>{group.match_reason}</span>
                </div>
                <button className="btn btn-primary btn-sm" onClick={() => navigate('/students/duplicates/merge', { state: { group } })}>Merge Records</button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: `repeat(${group.students.length}, 1fr)`, gap: 16 }}>
                {group.students.map((s) => (
                  <div key={s.id} style={{ padding: 16, background: 'var(--color-bg-tertiary)', borderRadius: 'var(--radius-md)' }}>
                    <div style={{ fontWeight: 600, marginBottom: 8 }}>{s.full_name}</div>
                    <div style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>ID: {s.student_id_number}</div>
                    <div style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>DOB: {s.date_of_birth}</div>
                    <div style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>Grade: {s.grade_name}</div>
                  </div>
                ))}
              </div>
            </div>
          ))}
          <div className="pagination">
            <div className="pagination-info">Showing {duplicates.length} of {total} duplicate groups</div>
            <div className="pagination-controls">
              <button className="page-btn" disabled={page === 1} onClick={() => setPage(page - 1)}>←</button>
              <span style={{ padding: '0 12px' }}>Page {page}</span>
              <button className="page-btn" disabled={duplicates.length < 10} onClick={() => setPage(page + 1)}>→</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_upload_batch, reprocess_upload_batch, list_students } from '../api-client';
import type { UploadBatchResponse, StudentResponse } from '../types';
export default function UploadBatchDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [batch, setBatch] = useState<UploadBatchResponse | null>(null);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [reprocessing, setReprocessing] = useState(false);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [b, s] = await Promise.all([
          get_upload_batch(id),
          list_students({ page_size: 100 })
        ]);
        setBatch(b);
        setStudents(s.items.filter(st => st.upload_batch_id === id));
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const handleReprocess = async () => {
    if (!id) return;
    setReprocessing(true);
    try {
      const updated = await reprocess_upload_batch(id);
      setBatch(updated);
      setToast('Reprocessing started');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setReprocessing(false);
    }
  };
  const statusPillClass = (status: string) => {
    switch (status) {
      case 'PENDING': return 'pill pill-pending';
      case 'PROCESSING': return 'pill pill-processing';
      case 'COMPLETED': return 'pill pill-completed';
      case 'FAILED': return 'pill pill-failed';
      case 'APPROVED': return 'pill pill-approved';
      case 'REJECTED': return 'pill pill-rejected';
      case 'EXPORTED': return 'pill pill-exported';
      default: return 'pill';
    }
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!batch) return <div className="error-message">Batch not found</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Upload Batch Details</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate('/uploads')}>Back</button>
          {batch.status === 'FAILED' && (
            <button className="btn btn-primary" onClick={handleReprocess} disabled={reprocessing}>
              {reprocessing ? 'Reprocessing...' : 'Reprocess'}
            </button>
          )}
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Filename</div>
              <div className="detail-value">{batch.filename}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value"><span className={statusPillClass(batch.status)}>{batch.status}</span></div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Total Records</div>
              <div className="detail-value">{batch.total_records}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Valid Records</div>
              <div className="detail-value">{batch.valid_records}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Invalid Records</div>
              <div className="detail-value">{batch.invalid_records}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Uploaded By</div>
              <div className="detail-value">{batch.uploaded_by || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created At</div>
              <div className="detail-value">{new Date(batch.created_at).toLocaleString()}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Updated At</div>
              <div className="detail-value">{new Date(batch.updated_at).toLocaleString()}</div>
            </div>
          </div>
          {batch.error_summary && (
            <div style={{ marginTop: '1rem' }}>
              <div className="detail-label">Error Summary</div>
              <div className="error-message" style={{ marginTop: '0.5rem' }}>{batch.error_summary}</div>
            </div>
          )}
        </div>
      </div>
      <h2 className="section-title">Students from this Batch</h2>
      <div className="card">
        <div className="card-body">
          {students.length === 0 ? (
            <div className="empty-state">No students in this batch</div>
          ) : (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Student ID</th>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Status</th>
                    <th>Errors</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map(s => (
                    <tr key={s.id} className="clickable" onClick={() => navigate(`/students/${s.id}`)}>
                      <td>{s.student_id}</td>
                      <td>{s.first_name} {s.last_name}</td>
                      <td>{s.email}</td>
                      <td><span className={statusPillClass(s.status)}>{s.status}</span></td>
                      <td>{s.validation_error_count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}